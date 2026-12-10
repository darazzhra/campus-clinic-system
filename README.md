# Campus Clinic

University healthcare appointment portal built with Vite, HTML, CSS, JavaScript, and Supabase.

## Current implementation

- Responsive login screen with Student and Clinic Staff account modes.
- Student sign-in requires campus email, Student ID, and password.
- Clinic Staff sign-in requires an authorized staff email and password.
- Supabase Auth integration scaffold (`src/services/auth.js`).
- PostgreSQL schema and Row Level Security policies (`supabase/schema.sql`).
- Role and active-account checks against the `profiles` table.

The role dashboards and appointment CRUD integration are the next implementation stage. This build intentionally does not provide fake/demo authentication or store passwords in browser storage.

## Requirements

- Node.js 20.19+ or 22.12+
- A Supabase project

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, copy the environment template with:

```powershell
Copy-Item .env.example .env
```

Then edit `.env` and add the Project URL and publishable/anon key from **Supabase Dashboard → Project Settings → API**. Restart the Vite server after changing `.env`.

## Configure the database

1. Open the Supabase project SQL Editor.
2. Run the complete contents of `supabase/schema.sql`.
3. In Authentication settings, keep public sign-up disabled for this campus-issued account workflow.
4. Create/invite each user through a trusted administrative process. Create a matching row in `public.profiles` with the same Auth user UUID. For students, set `role = 'student'` and their unique `student_id`. For clinic staff, set `role = 'clinic_staff'` and leave `student_id` null. Add staff to `public.clinic_staff` if staff directory data is required.
5. Ensure staff accounts are created only by authorized administrators. Never expose a Supabase service-role key in frontend code or `.env` variables prefixed with `VITE_`.

## Important security notes

- The browser uses only the Supabase publishable/anon key. RLS is the actual data access boundary.
- Passwords are managed by Supabase Auth; this project does not store passwords in `localStorage`.
- Student ID is checked against the authenticated user's profile after email/password authentication. The database must contain trusted, pre-provisioned student records.
- Do not use real patient/medical data until the clinic has approved the privacy, access-control, backup, and operational requirements.

## Logo

Place the official campus logo image at `public/logo.png`. The login screen has a text fallback if the image is not present.
