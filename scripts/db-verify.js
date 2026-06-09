const fs = require("fs");
const path = require("path");
const { createPool } = require("@vercel/postgres");

// Load .env.local variables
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

if (!process.env.POSTGRES_URL) {
  console.error("❌ Error: POSTGRES_URL environment variable is missing from .env.local");
  process.exit(1);
}

const pool = createPool({
  connectionString: process.env.POSTGRES_URL,
});

const REQUIRED_TABLES = [
  "leads",
  "tenants",
  "admins",
  "onboarding_questions",
  "onboarding_options",
  "app_config",
  "onboarding_flows",
  "admin_email_logs",
  "partner_tenant_access",
  "journey_assignments",
  "journey_responses",
  "onboarding_cases",
  "onboarding_case_participants",
  "onboarding_invites",
  "onboarding_case_responses",
  "sizing_assessments"
];

async function main() {
  console.log("=== STARTING DATABASE VERIFICATION ===");
  let hasErrors = false;

  // 1. Check database connection
  try {
    await pool.query("SELECT NOW()");
    console.log("✅ Database connection: Successful");
  } catch (err) {
    console.error("❌ Database connection: Failed");
    console.error(err);
    process.exit(1);
  }

  // 2. Verify all tables exist
  console.log("\nVerifying database tables...");
  const tableRes = await pool.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public';
  `);

  const existingTables = tableRes.rows.map(row => row.table_name);
  for (const table of REQUIRED_TABLES) {
    if (existingTables.includes(table)) {
      console.log(`  ✅ Table '${table}' exists`);
    } else {
      console.error(`  ❌ Table '${table}' is MISSING`);
      hasErrors = true;
    }
  }

  // 3. Verify Default Tenant exists
  console.log("\nVerifying seed data...");
  const tenantSlug = process.env.DEFAULT_TENANT_SLUG || "cognna";
  const tenantRes = await pool.query(
    "SELECT id, name FROM tenants WHERE slug = $1 LIMIT 1",
    [tenantSlug]
  );

  if (tenantRes.rows.length > 0) {
    console.log(`  ✅ Tenant '${tenantSlug}' is present (ID: ${tenantRes.rows[0].id})`);
  } else {
    console.error(`  ❌ Tenant '${tenantSlug}' is MISSING from 'tenants' table`);
    hasErrors = true;
  }

  // 4. Verify Admin exists
  const adminEmail = process.env.ADMIN_EMAIL || "admin@admin.com";
  const adminRes = await pool.query(
    "SELECT id, role_type FROM admins WHERE email = $1 LIMIT 1",
    [adminEmail.toLowerCase()]
  );

  if (adminRes.rows.length > 0) {
    console.log(`  ✅ Admin '${adminEmail}' is present (Role: ${adminRes.rows[0].role_type})`);
  } else {
    console.error(`  ❌ Admin '${adminEmail}' is MISSING from 'admins' table`);
    hasErrors = true;
  }

  console.log("\n-------------------------------------------");
  if (hasErrors) {
    console.error("❌ VERIFICATION FAILED: Some database checks did not pass.");
    process.exit(1);
  } else {
    console.log("✅ VERIFICATION SUCCESSFUL: Database is fully initialized and valid!");
    process.exit(0);
  }
}

main()
  .catch((err) => {
    console.error("\n❌ Verification script crashed:", err);
    process.exit(1);
  })
  .finally(() => {
    pool.end();
  });
