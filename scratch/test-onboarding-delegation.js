const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

// Load env variables
const envLocalPath = path.join(__dirname, "../.env.local");
if (fs.existsSync(envLocalPath)) {
  const envConfig = fs.readFileSync(envLocalPath, "utf-8");
  envConfig.split("\n").forEach((line) => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1];
      let value = match[2] || "";
      if (value.startsWith('"') && value.endsWith('"')) {
        value = value.substring(1, value.length - 1);
      }
      process.env[key] = value;
    }
  });
}

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const BASE_URL = "http://localhost:3000";
const SECRET = new TextEncoder().encode(
  process.env.USER_JWT_SECRET || process.env.ADMIN_JWT_SECRET || "dev-secret-change-in-prod-min-32-chars!!"
);

async function signUserToken(payload) {
  const { SignJWT } = await import("jose");
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(SECRET);
}

async function runTests() {
  console.log("=== STARTING ONBOARDING DELEGATION TESTS ===");

  // Resolve default tenant
  const { data: tenant } = await supabase
    .from("tenants")
    .select("id, slug")
    .eq("slug", "cognna")
    .single();

  if (!tenant) {
    throw new Error("Default tenant 'cognna' not found in database.");
  }
  console.log(`Using Tenant: ${tenant.slug} (${tenant.id})`);

  // Create clean mock emails
  const execEmail = `test-exec-${Math.random().toString(36).substring(7)}@test.com`;
  const techEmail = `test-tech-${Math.random().toString(36).substring(7)}@test.com`;
  console.log(`Mock Executive Email: ${execEmail}`);
  console.log(`Mock Teammate Email: ${techEmail}`);

  // Create Executive Lead in DB
  const { data: lead, error: leadErr } = await supabase
    .from("leads")
    .insert({
      tenant_id: tenant.id,
      email: execEmail,
      persona: "CISO",
      industry: "Banking",
      company_size: "101-500",
      main_challenge: "Slow response",
    })
    .select("id")
    .single();

  if (leadErr || !lead) {
    throw new Error(`Failed to create mock executive lead: ${leadErr?.message}`);
  }
  console.log(`Created lead ID: ${lead.id}`);

  // Sign JWT for Executive
  const execToken = await signUserToken({
    sub: lead.id,
    email: execEmail,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
  });

  const execHeaders = {
    "Content-Type": "application/json",
    Cookie: `user_session=${execToken}; cognna_tenant=${tenant.slug}`,
  };

  // 1. Create onboarding case
  console.log("\n[Test 1] POST /api/onboarding/case...");
  let res = await fetch(`${BASE_URL}/api/onboarding/case?tenant=${tenant.slug}`, {
    method: "POST",
    headers: execHeaders,
  });
  let data = await res.json();
  if (!res.ok) throw new Error(`POST /api/onboarding/case failed: ${JSON.stringify(data)}`);
  console.log("Response:", data);
  const caseId = data.case.id;

  // 2. Create teammate invite
  console.log("\n[Test 2] POST /api/onboarding/case/invite...");
  res = await fetch(`${BASE_URL}/api/onboarding/case/invite?tenant=${tenant.slug}`, {
    method: "POST",
    headers: execHeaders,
    body: JSON.stringify({ email: techEmail, name: "Ahmed Tech" }),
  });
  data = await res.json();
  if (!res.ok) throw new Error(`POST /api/onboarding/case/invite failed: ${JSON.stringify(data)}`);
  console.log("Response:", data);
  const inviteToken = data.token;

  // 3. Validate invite token
  console.log("\n[Test 3] GET /api/onboarding/invite/[token]...");
  res = await fetch(`${BASE_URL}/api/onboarding/invite/${inviteToken}?tenant=${tenant.slug}`);
  data = await res.json();
  if (!res.ok) throw new Error(`GET /api/onboarding/invite/${inviteToken} failed: ${JSON.stringify(data)}`);
  console.log("Response:", data);

  // 4. Send OTP for Teammate and extract OTP from DB
  console.log("\n[Test 4] Requesting OTP and extracting from DB...");
  res = await fetch(`${BASE_URL}/api/send-otp?tenant=${tenant.slug}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: techEmail }),
  });
  if (!res.ok) throw new Error("Failed to send OTP to teammate.");

  // Sleep 1 second for DB write
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Query database for OTP code
  const { data: techLead } = await supabase
    .from("leads")
    .select("email_content")
    .eq("tenant_id", tenant.id)
    .eq("email", techEmail)
    .single();

  if (!techLead?.email_content) {
    throw new Error("Teammate lead or OTP email_content not found in DB.");
  }

  // Extract 6-digit OTP code using regex
  const otpMatch = techLead.email_content.match(/font-size:\s*42px;[^>]*>(\d{6})<\/span>/);
  if (!otpMatch) {
    throw new Error("Could not parse OTP code from email content HTML.");
  }
  const otpCode = otpMatch[1];
  console.log(`Extracted OTP Code: ${otpCode}`);

  // 5. Accept invite as teammate
  console.log("\n[Test 5] POST /api/onboarding/invite/[token]/accept...");
  res = await fetch(`${BASE_URL}/api/onboarding/invite/${inviteToken}/accept?tenant=${tenant.slug}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: techEmail, code: otpCode }),
  });
  data = await res.json();
  if (!res.ok) throw new Error(`Accept invite failed: ${JSON.stringify(data)}`);
  console.log("Response:", data);

  // Grab teammate session cookie from response headers
  const setCookie = res.headers.get("set-cookie");
  const teammateSessionToken = setCookie?.match(/user_session=([^;]+)/)?.[1];
  if (!teammateSessionToken) {
    throw new Error("Failed to retrieve user_session cookie for teammate.");
  }

  const techHeaders = {
    "Content-Type": "application/json",
    Cookie: `user_session=${teammateSessionToken}; cognna_tenant=${tenant.slug}`,
  };

  // 6. Save response as teammate
  console.log("\n[Test 6] POST /api/onboarding/case/[caseId]/response...");
  res = await fetch(`${BASE_URL}/api/onboarding/case/${caseId}/response?tenant=${tenant.slug}`, {
    method: "POST",
    headers: techHeaders,
    body: JSON.stringify({
      section: "technical",
      step_index: 2,
      field_id: "selectedAssets",
      value: ["windows", "linux", "firewall", "aws"],
    }),
  });
  data = await res.json();
  if (!res.ok) throw new Error(`Save response failed: ${JSON.stringify(data)}`);
  console.log("Response:", data);

  // 7. Complete technical section
  console.log("\n[Test 7] POST /api/onboarding/case/[caseId]/complete-section...");
  res = await fetch(`${BASE_URL}/api/onboarding/case/${caseId}/complete-section?tenant=${tenant.slug}`, {
    method: "POST",
    headers: techHeaders,
    body: JSON.stringify({ section: "technical" }),
  });
  data = await res.json();
  if (!res.ok) throw new Error(`Complete technical section failed: ${JSON.stringify(data)}`);
  console.log("Response:", data);

  // 8. Fetch dashboard data (merged)
  console.log("\n[Test 8] GET /api/onboarding/case/[caseId]/dashboard...");
  res = await fetch(`${BASE_URL}/api/onboarding/case/${caseId}/dashboard?tenant=${tenant.slug}`, {
    headers: execHeaders, // executive requests dashboard
  });
  data = await res.json();
  if (!res.ok) throw new Error(`Fetch dashboard failed: ${JSON.stringify(data)}`);
  console.log("Response:", data);

  console.log("\n=== ALL TESTS PASSED SUCCESSFULLY! ===");
}

runTests().catch((err) => {
  console.error("\nTEST RUN FAILED:", err);
  process.exit(1);
});
