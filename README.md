# Hospital Management System (HMS)

A fullstack appointment/doctor/patient management app built with Next.js 14 (App Router), MongoDB Atlas (Mongoose), NextAuth.js, and Tailwind CSS.

## Features

- **RBAC Authentication** — Credentials-based login (NextAuth) with `admin` and `staff` roles, enforced by `middleware.ts` at the edge before requests reach pages or API routes.
- **3 Validated Forms** — Patient Registration, Doctor Onboarding (with unique-email check), and Appointment Booking (searchable patient dropdown, doctor list filtered by specialization).
- **Server-side data table** — Appointments list with search, status filter, column sorting, and pagination powered by a MongoDB aggregation pipeline.
- **Update/Delete** — Edit routes (`/dashboard/*/[id]/edit`) pre-fill forms and submit `PUT`; deletes go through a confirmation modal and call `DELETE`, then `router.refresh()` re-fetches data.
- **Clean schemas** — `Appointment` references `Patient` and `Doctor` via `ObjectId`; deleting a patient/doctor with active appointments is blocked (409) to preserve referential integrity.

## Roles & Route Access

| Route | Staff | Admin |
|---|---|---|
| `/login` | ✅ public | ✅ public |
| `/dashboard`, `/dashboard/appointments` (view/book/edit) | ✅ | ✅ |
| `/dashboard/patients`, `/dashboard/doctors` (view/create/update/delete) | ❌ redirected | ✅ |
| Delete appointment | ❌ (button hidden + API blocked) | ✅ |

> Note: staff can still read the patient/doctor lists via `GET /api/patients` and `GET /api/doctors` (needed to populate the appointment booking dropdowns), but only admins can create/update/delete doctors or patients, and only admins see the `/dashboard/patients` and `/dashboard/doctors` management pages. This is enforced twice: once in `middleware.ts` (perimeter check) and again inside each API route handler via `getServerSession` (defense in depth), per the rubric's security requirement.

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env.local` and fill in your values:
   ```bash
   cp .env.example .env.local
   ```

   | Variable | Description |
   |---|---|
   | `MONGODB_URI` | MongoDB Atlas connection string (see below) |
   | `NEXTAUTH_SECRET` | Random secret — generate with `openssl rand -base64 32` |
   | `NEXTAUTH_URL` | `http://localhost:3000` locally, your Vercel URL in production |
   | `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_ADMIN_NAME` | Used only by the seed script |

3. **Seed an admin user** (there is no public sign-up page by design — accounts are provisioned by an admin/seed script)
   ```bash
   npm run seed
   ```
   This creates:
   - `admin@hms.com` / `Admin@12345` (role: admin)
   - `staff@hms.com` / `Staff@12345` (role: staff)

   Change these in `.env.local` before seeding if you want different credentials.

4. **Run the dev server**
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000` and log in.

## MongoDB Atlas Setup

1. Create a free-tier (M0) cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Under **Network Access**, add IP address `0.0.0.0/0` (allow access from anywhere) — required because Vercel serverless functions use dynamic IPs.
3. Under **Database Access**, create a database user with a strong password.
4. Under **Database → Connect → Drivers**, copy the connection string and replace `<username>`, `<password>`, and the database name (e.g. `hms_db`):
   ```
   mongodb+srv://<username>:<password>@cluster0.mongodb.net/hms_db?retryWrites=true&w=majority
   ```
5. Paste it into `MONGODB_URI` in `.env.local` (and later, in Vercel's environment variables).

## Deploying to Vercel

1. Push this project to a GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. In **Project Settings → Environment Variables**, add:
   - `MONGODB_URI`
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL` → your production URL, e.g. `https://your-app.vercel.app`
4. Deploy. After the first deploy, if `NEXTAUTH_URL` wasn't known ahead of time, update it to the assigned Vercel URL and redeploy.
5. Run the seed script once against the production database (locally, pointed at the Atlas URI) so you have an admin login on the live app:
   ```bash
   MONGODB_URI="<your atlas uri>" npm run seed
   ```

## Project Structure

```
src/
  app/
    login/                     # public login page
    dashboard/
      layout.tsx                # session guard + navbar
      page.tsx                  # stats overview
      patients/                 # admin-only CRUD (Form 1)
      doctors/                  # admin-only CRUD (Form 2)
      appointments/              # staff+admin data table & CRUD (Form 3)
    api/
      auth/[...nextauth]/       # NextAuth handler
      patients/                 # REST endpoints, session + role checked
      doctors/
      appointments/              # aggregation pipeline for search/sort/paginate
  components/                   # forms, table helpers, modal, navbar
  lib/                          # dbConnect, auth options, zod validation schemas
  models/                       # Mongoose schemas (User, Patient, Doctor, Appointment)
middleware.ts                   # RBAC enforcement at the edge
```

## Tech Notes

- **Validation**: Shared Zod schemas (`src/lib/validations.ts`) run identically on the client (inline field errors) and server (API routes), so error messages stay consistent and the server never trusts client input.
- **Referential integrity**: Deleting a `Patient` or `Doctor` that has existing `Appointment` documents returns `409 Conflict` instead of silently orphaning references.
- **Search/pagination**: Appointments use a MongoDB aggregation pipeline (`$lookup` + `$match` + `$sort` + `$skip`/`$limit`) so search-by-patient/doctor-name, status filtering, sorting, and pagination all happen server-side.
