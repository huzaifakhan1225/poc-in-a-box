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
  const migrationsDir = path.join(__dirname, "../supabase/migrations");
  
  if (!fs.existsSync(migrationsDir)) {
    console.error("Migrations directory not found at:", migrationsDir);
    process.exit(1);
  }

  // Read all files in the migrations directory and sort them alphabetically
  const files = fs.readdirSync(migrationsDir)
    .filter(file => file.endsWith(".sql"))
    .sort();

  console.log(`Found ${files.length} migrations to apply.`);

  for (const file of files) {
    const sqlPath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(sqlPath, "utf-8");

    console.log(`Applying database migration: ${file}...`);
    try {
      await pool.query(sql);
      console.log(`Successfully applied: ${file}`);
    } catch (err) {
      console.error(`Failed to apply migration: ${file}`);
      throw err;
    }
  }

  console.log("\nAll migrations applied successfully!");
}

main()
  .catch((err) => {
    console.error("Migration suite failed:", err);
    process.exit(1);
  })
  .finally(() => {
    pool.end();
  });
