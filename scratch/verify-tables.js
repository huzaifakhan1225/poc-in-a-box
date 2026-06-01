const fs = require("fs");
const path = require("path");
const { createPool } = require("@vercel/postgres");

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

const pool = createPool({
  connectionString: process.env.POSTGRES_URL,
});

async function main() {
  console.log("Querying list of tables in public schema...");
  const res = await pool.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    ORDER BY table_name;
  `);

  console.log(`\nFound ${res.rows.length} public tables:`);
  res.rows.forEach(row => {
    console.log(` - ${row.table_name}`);
  });

  // Verify a few key tables are there
  const expectedTables = [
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
    "onboarding_case_responses"
  ];

  const actualTables = res.rows.map(row => row.table_name);
  const missingTables = expectedTables.filter(t => !actualTables.includes(t));

  if (missingTables.length > 0) {
    console.error("\n❌ Error: The following expected tables are missing:");
    missingTables.forEach(t => console.error(` - ${t}`));
    process.exit(1);
  } else {
    console.log("\n✅ Success: All expected tables exist in the database!");
  }
}

main()
  .catch((err) => {
    console.error("Verification failed:", err);
    process.exit(1);
  })
  .finally(() => {
    pool.end();
  });
