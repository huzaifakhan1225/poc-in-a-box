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

async function main() {
  const sqlPath = path.join(__dirname, "../supabase/migrations/017_sizing_assessments.sql");
  if (!fs.existsSync(sqlPath)) {
    console.error("❌ Error: Migration file 017 not found at:", sqlPath);
    process.exit(1);
  }

  const sql = fs.readFileSync(sqlPath, "utf-8");
  console.log("Applying 017_sizing_assessments.sql...");

  try {
    await pool.query(sql);
    console.log("✅ Successfully applied sizing_assessments migration!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Failed to apply sizing_assessments migration:");
    console.error(err);
    process.exit(1);
  } finally {
    pool.end();
  }
}

main();
