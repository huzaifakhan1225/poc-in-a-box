# Database Setup & Verification Guide

This guide describes how to configure, initialize, and verify the PostgreSQL/Supabase database for this project.

---

## 1. Prerequisites

Make sure you have:
1. **Node.js** (v18 or higher recommended).
2. A running **PostgreSQL** or **Supabase** instance.
3. Access credentials for the database.

---

## 2. Environment Configuration

Create a file named `.env.local` in the project root (copied from `.env.local.example` or configured manually) and include the following credentials:

```env
# PostgreSQL connection URL (e.g. Supabase connection pooler or direct connection)
POSTGRES_URL="postgres://username:password@host:port/database?sslmode=require"

# Initial Admin Credentials (used during setup/seeding)
ADMIN_EMAIL="admin@admin.com"
ADMIN_PASSWORD="Admin@12"
DEFAULT_TENANT_SLUG="cognna"

# Supabase Client Credentials
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
```

---

## 3. Database Initialization (Setup)

To apply all SQL migrations in chronological order and seed the initial admin account, run:

```bash
npm run db:setup
```

### What this script does:
1. Parses your `.env.local` configuration.
2. Locates all SQL migrations under `supabase/migrations/` (from `001_...` to `014_...`).
3. Executes them sequentially in alphabetical order.
4. Checks if the default tenant (`cognna`) is present.
5. Hashes the `ADMIN_PASSWORD` using `bcryptjs` and inserts the initial administrator account into the `admins` table.

---

## 4. Verification

To verify that the database is fully initialized and matches the application structure, run the verification script:

```bash
npm run db:verify
```

### What this script verifies:
1. Active database connectivity via `POSTGRES_URL`.
2. Existence of all **15 required public tables**:
   - `leads`
   - `tenants`
   - `admins`
   - `onboarding_questions`
   - `onboarding_options`
   - `app_config`
   - `onboarding_flows`
   - `admin_email_logs`
   - `partner_tenant_access`
   - `journey_assignments`
   - `journey_responses`
   - `onboarding_cases`
   - `onboarding_case_participants`
   - `onboarding_invites`
   - `onboarding_case_responses`
3. Presence of the default tenant (`cognna`) in the `tenants` table.
4. Presence of the seeded admin account in the `admins` table.

A successful run will print:
`✅ VERIFICATION SUCCESSFUL: Database is fully initialized and valid!`

---

## 5. Directory Structure Reference
* `supabase/migrations/`: Chronological list of SQL migration files.
* `scripts/db-setup.js`: Automation setup script.
* `scripts/db-verify.js`: Automation verification script.
