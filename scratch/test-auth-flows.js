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

async function runTests() {
  console.log("=== STARTING AUTH FLOW TESTS ===");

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

  const mockEmail = `test-auth-${Math.random().toString(36).substring(7)}@test.com`;
  console.log(`Mock Email: ${mockEmail}`);

  // 1. Try to SIGN IN with a non-existent email -> should fail
  console.log("\n[Test 1] POST /api/send-otp (Sign-in, non-existent)...");
  let res = await fetch(`${BASE_URL}/api/send-otp?tenant=${tenant.slug}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: mockEmail, flow: "signin" }),
  });
  let data = await res.json();
  if (res.status === 400 && data.error === "No account found with this email. Please sign up first.") {
    console.log("✅ Success: Correctly blocked sign-in for non-existent email!");
  } else {
    throw new Error(`Unexpected response for non-existent sign-in: Status ${res.status}, body: ${JSON.stringify(data)}`);
  }

  // 2. SIGN UP with the email -> should succeed
  console.log("\n[Test 2] POST /api/send-otp (Sign-up, new email)...");
  res = await fetch(`${BASE_URL}/api/send-otp?tenant=${tenant.slug}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: mockEmail, phone: "+966 500000000", flow: "signup" }),
  });
  data = await res.json();
  if (res.ok && data.success) {
    console.log("✅ Success: OTP sent for signup!");
  } else {
    throw new Error(`Failed to send OTP for signup: Status ${res.status}, body: ${JSON.stringify(data)}`);
  }

  // Find the generated OTP code in the database
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const { data: lead } = await supabase
    .from("leads")
    .select("email_content")
    .eq("tenant_id", tenant.id)
    .eq("email", mockEmail)
    .single();

  const otpMatch = lead?.email_content?.match(/font-size:\s*42px;[^>]*>(\d{6})<\/span>/);
  if (!otpMatch) {
    throw new Error("Could not retrieve OTP from database.");
  }
  const otpCode = otpMatch[1];
  console.log(`Extracted OTP: ${otpCode}`);

  // Verify the OTP to create the user session and mark verified
  console.log("\n[Test 3] POST /api/verify-otp...");
  res = await fetch(`${BASE_URL}/api/verify-otp?tenant=${tenant.slug}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: mockEmail, code: otpCode }),
  });
  data = await res.json();
  if (res.ok && data.success) {
    console.log("✅ Success: OTP verified!");
  } else {
    throw new Error(`Failed to verify OTP: Status ${res.status}, body: ${JSON.stringify(data)}`);
  }

  // Mark the user as completed (simulate finished onboarding)
  await supabase
    .from("leads")
    .update({ completed_at: new Date().toISOString() })
    .eq("tenant_id", tenant.id)
    .eq("email", mockEmail);
  console.log("Simulated onboarding completion for mock user.");

  // 3. Try to SIGN UP with the email again -> should fail since they completed onboarding
  console.log("\n[Test 4] POST /api/send-otp (Sign-up, already registered)...");
  res = await fetch(`${BASE_URL}/api/send-otp?tenant=${tenant.slug}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: mockEmail, phone: "+966 500000000", flow: "signup" }),
  });
  data = await res.json();
  if (res.status === 400 && data.error === "This email is already registered. Please sign in instead.") {
    console.log("✅ Success: Correctly blocked signup for already registered email!");
  } else {
    throw new Error(`Unexpected response for already registered signup: Status ${res.status}, body: ${JSON.stringify(data)}`);
  }

  // 4. Try to SIGN IN with the email -> should succeed since they exist
  console.log("\n[Test 5] POST /api/send-otp (Sign-in, registered email)...");
  res = await fetch(`${BASE_URL}/api/send-otp?tenant=${tenant.slug}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: mockEmail, flow: "signin" }),
  });
  data = await res.json();
  if (res.ok && data.success) {
    console.log("✅ Success: OTP sent for sign-in!");
  } else {
    throw new Error(`Failed to send OTP for sign-in: Status ${res.status}, body: ${JSON.stringify(data)}`);
  }

  console.log("\n=== ALL AUTH FLOW TESTS PASSED SUCCESSFULLY! ===");
}

runTests().catch((err) => {
  console.error("\n❌ Test Suite Failed:", err);
  process.exit(1);
});
