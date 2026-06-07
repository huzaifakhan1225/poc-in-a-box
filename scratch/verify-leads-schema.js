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
  const res = await pool.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'leads';
  `);
  console.log("Columns in 'leads' table:");
  res.rows.forEach(row => {
    console.log(`- ${row.column_name}: ${row.data_type}`);
  });
}

main()
  .catch((err) => {
    console.error("Verification failed:", err);
  })
  .finally(() => {
    pool.end();
  });
