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

const pool = createPool({
  connectionString: process.env.POSTGRES_URL,
});

async function main() {
  const sqlPath = path.join(__dirname, "../supabase/migrations/014_onboarding_cases.sql");
  const sql = fs.readFileSync(sqlPath, "utf-8");

  console.log("Applying database migration 014...");
  await pool.query(sql);
  console.log("Migration applied successfully!");
}

main()
  .catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  })
  .finally(() => {
    pool.end();
  });
