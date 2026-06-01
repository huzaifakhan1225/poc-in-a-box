const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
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

async function runMigrations() {
  const migrationsDir = path.join(__dirname, "../supabase/migrations");
  
  if (!fs.existsSync(migrationsDir)) {
    console.error("❌ Error: Migrations directory not found at:", migrationsDir);
    process.exit(1);
  }

  const files = fs.readdirSync(migrationsDir)
    .filter(file => file.endsWith(".sql"))
    .sort();

  console.log(`Found ${files.length} migration files to apply.`);

  for (const file of files) {
    const sqlPath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(sqlPath, "utf-8");

    console.log(`Applying migration: ${file}...`);
    try {
      await pool.query(sql);
      console.log(`✅ Successfully applied: ${file}`);
    } catch (err) {
      console.error(`❌ Failed to apply migration: ${file}`);
      throw err;
    }
  }
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL || "admin@admin.com";
  const password = process.env.ADMIN_PASSWORD || "Admin@12";
  const tenantSlug = process.env.DEFAULT_TENANT_SLUG || "cognna";

  console.log(`\nSeeding initial admin account: ${email}...`);

  // 1. Fetch default tenant
  const tenantRes = await pool.query(
    "SELECT id, slug FROM tenants WHERE slug = $1 LIMIT 1",
    [tenantSlug]
  );

  if (tenantRes.rows.length === 0) {
    throw new Error(`Tenant with slug "${tenantSlug}" not found in 'tenants' table. Did migrations run successfully?`);
  }

  const tenant = tenantRes.rows[0];
  console.log(`Found tenant "${tenant.slug}" with ID: ${tenant.id}`);

  // 2. Check if admin already exists
  const adminRes = await pool.query(
    "SELECT id FROM admins WHERE email = $1 AND tenant_id = $2 LIMIT 1",
    [email.toLowerCase(), tenant.id]
  );

  if (adminRes.rows.length > 0) {
    console.log(`Admin user "${email}" already exists. Skipping admin seed.`);
    return;
  }

  // 3. Hash and Insert
  console.log("Hashing password...");
  const passwordHash = await bcrypt.hash(password, 12);

  console.log("Inserting admin record into 'admins' table...");
  await pool.query(
    `INSERT INTO admins (tenant_id, email, password_hash, role_type)
     VALUES ($1, $2, $3, $4)`,
    [tenant.id, email.toLowerCase(), passwordHash, "owner"]
  );

  console.log(`✅ Admin account created successfully!`);
}

async function main() {
  console.log("=== STARTING DATABASE SETUP ===");
  await runMigrations();
  await seedAdmin();
  console.log("\n=== DATABASE SETUP COMPLETED SUCCESSFULY ===");
}

main()
  .catch((err) => {
    console.error("\n❌ Database setup failed:", err);
    process.exit(1);
  })
  .finally(() => {
    pool.end();
  });
