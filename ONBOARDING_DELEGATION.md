# Onboarding Delegation Feature Documentation

This document serves as a reference for the technical onboarding delegation feature implemented in the POC-in-a-box workspace.

---

## 1. Architectural Overview

The core concept is to shift from a single-lead onboarding system to a shared **onboarding case** model:
- **Lead**: Represents an individual user (executive, technical teammate, etc.).
- **Onboarding Case**: Represents the single shared case instance for a specific company or demo.
- **Participants**: Connects multiple leads (e.g. CISO, CTO, Developer) to the same onboarding case.
- **Responses**: Answers are stored per case, section, and field. When fetching the dashboard config, answers from all participants are merged.
- **Fallbacks**: If technical answers are not yet provided by a teammate, the dashboard uses default assumptions, marked by a visual pending banner.

---

## 2. Database Schema

Defined in `supabase/migrations/014_onboarding_cases.sql`.

### `onboarding_cases`
Tracks the global status of the shared case.
* `id` (UUID, PK)
* `tenant_id` (UUID, FK to `tenants`)
* `sponsor_lead_id` (UUID, FK to `leads` - the lead who created the case)
* `company_name` (TEXT)
* `status` (TEXT: `draft` | `delegated` | `technical_pending` | `ready` | `completed`)
* `created_at` / `updated_at` / `completed_at` (TIMESTAMPTZ)

### `onboarding_case_participants`
Links leads to cases with specific roles.
* `id` (UUID, PK)
* `case_id` (UUID, FK to `onboarding_cases`)
* `lead_id` (UUID, FK to `leads`, nullable before accept)
* `role` (TEXT: `executive` | `technical_contributor`)
* `invited_email` (TEXT)
* `invited_name` (TEXT)
* `status` (TEXT: `invited` | `accepted` | `in_progress` | `completed`)
* `created_at` / `accepted_at` / `completed_at` (TIMESTAMPTZ)
* *Constraint*: UNIQUE (`case_id`, `invited_email`)

### `onboarding_invites`
Stores secure tokens to invite teammates.
* `id` (UUID, PK)
* `case_id` (UUID, FK to `onboarding_cases`)
* `invited_by_lead_id` (UUID, FK to `leads`)
* `invited_email` (TEXT)
* `invited_role` (TEXT)
* `token` (TEXT, UNIQUE)
* `expires_at` / `accepted_at` / `revoked_at` (TIMESTAMPTZ)
* `created_at` (TIMESTAMPTZ)

### `onboarding_case_responses`
Stores responses key-value style.
* `id` (UUID, PK)
* `case_id` (UUID, FK to `onboarding_cases`)
* `participant_id` (UUID, FK to `onboarding_case_participants`)
* `section` (TEXT: `business` | `technical` | `shared`)
* `step_index` (INTEGER)
* `field_id` (TEXT)
* `value` (JSONB)
* `created_at` / `updated_at` (TIMESTAMPTZ)
* *Constraint*: UNIQUE (`case_id`, `step_index`, `field_id`)

---

## 3. Backend API Endpoints

All API endpoints are implemented under `app/api/onboarding/`:

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/onboarding/case` | Scopes or creates the active case and the executive participant. |
| `POST` | `/api/onboarding/case/invite` | Generates a new invitation token and creates the teammate participant entry. |
| `GET` | `/api/onboarding/invite/[token]` | Validates a delegation invite token and returns details of the case and inviter. |
| `POST` | `/api/onboarding/invite/[token]/accept` | Accepts invite via OTP verification, links the teammate to the case, and sets the user cookie session. |
| `GET` | `/api/onboarding/case/current` | Resolves the case, active role, and completeness status for the current session. |
| `POST` | `/api/onboarding/case/[caseId]/response` | Dynamically saves field inputs to `onboarding_case_responses`. |
| `POST` | `/api/onboarding/case/[caseId]/complete-section` | Marks the executive (`business`) or technical (`technical`) sections complete. |
| `GET` | `/api/onboarding/case/[caseId]/dashboard` | Returns a merged configuration of responses. Applies default fallback assumptions if the technical section is not complete. |

---

## 4. Frontend Flow Paths

1. **Executive Flow** (`app/onboarding/amplitude/AmplitudeFlow.tsx`):
   - Executive fills their basic profile.
   - If executive title is selected, they are shown a choice to **Invite a Technical Teammate**.
   - Input fields let them enter name & email, generating a shareable link (`/onboarding/invite?token=XYZ&tenant=TENANT_SLUG`).
   - Clicking **Continue experience now** routes them to `/dashboard` with placeholder assumptions.
   - Intermediate and final answers are synced to the backend case on step change.

2. **Invite Landing** (`app/onboarding/invite/page.tsx`):
   - Teammate opens link, validates details.
   - Enters email to receive a 6-digit OTP code.
   - Verifies OTP, logs in, and gets directed to the technical onboarding screen.

3. **Technical Onboarding** (`app/onboarding/technical/page.tsx`):
   - Dedicated flow for the teammate containing endpoints, databases, cloud, and log choices.
   - Saves responses to case, completes technical onboarding, and forwards them to the shared `/dashboard`.

4. **Dashboard View** (`app/dashboard/page.tsx`):
   - Shows a premium status alert badge indicating technical data progress:
     - **Pending**: *"Technical inputs pending — using default assumptions (Teammate: example@email.com)"* (with "Resend Invite" link).
     - **Completed**: *"Technical inputs verified (Updated by example@email.com)"*.
   - Uses actual assets once verified, or loads fallback defaults when pending.

---

## 5. Verification & Testing

Automated integration tests are located at `scratch/test-onboarding-delegation.js`.
To run tests locally:
```bash
node scratch/test-onboarding-delegation.js
```
The test suite validates:
1. Creation of onboarding cases and matching executive roles.
2. Token generation and metadata lookup.
3. OTP dispatch matching user email database logs.
4. Token acceptance and session cookie allocation.
5. Bidirectional progress saving.
6. Merged dashboard response validation.
