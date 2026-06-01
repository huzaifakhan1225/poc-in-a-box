const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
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
  const email = process.env.ADMIN_EMAIL || "admin@admin.com";
  const password = process.env.ADMIN_PASSWORD || "Admin@12";
  const tenantSlug = process.env.DEFAULT_TENANT_SLUG || "cognna";

  console.log(`Starting admin seed for: ${email}...`);

  // 1. Fetch the tenant
  const tenantRes = await pool.query(
    "SELECT id, slug FROM tenants WHERE slug = $1 LIMIT 1",
    [tenantSlug]
  );

  if (tenantRes.rows.length === 0) {
    throw new Error(`Tenant with slug "${tenantSlug}" not found. Did you run the migrations?`);
  }

  const tenant = tenantRes.rows[0];
  console.log(`Found tenant "${tenant.slug}" with ID: ${tenant.id}`);

  // 2. Check if admin already exists
  const adminRes = await pool.query(
    "SELECT id FROM admins WHERE email = $1 AND tenant_id = $2 LIMIT 1",
    [email.toLowerCase(), tenant.id]
  );

  if (adminRes.rows.length > 0) {
    console.log(`Admin "${email}" already exists for tenant "${tenantSlug}". Skipping seed.`);
    return;
  }

  // 3. Hash password and insert admin
  console.log("Hashing password...");
  const passwordHash = await bcrypt.hash(password, 12);

  console.log("Inserting admin record...");
  await pool.query(
    `INSERT INTO admins (tenant_id, email, password_hash, role_type)
     VALUES ($1, $2, $3, $4)`,
    [tenant.id, email.toLowerCase(), passwordHash, "owner"]
  );

  console.log(`✅ Success: Admin account created successfully!`);
  console.log(`Email: ${email}`);
  console.log(`Password: ${password}`);
  console.log(`Tenant Slug: ${tenantSlug}`);
}

main()
  .catch((err) => {
    console.error("❌ Seeding failed:", err);
    process.exit(1);
  })
  .finally(() => {
    pool.end();
  });
