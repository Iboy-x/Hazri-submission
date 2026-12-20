# Haziri

**One event. One link. Zero spreadsheet chaos.**

Haziri is an event registration, ticketing and participant-management platform
built for Pakistani university societies, hackathons, workshops, conferences and
communities. Create an event, share one public link, collect registrations with
a custom form, issue secure QR tickets, scan attendees in at the door, and watch
attendance update live.

Built as an MVP for a 72-hour buildathon.

---

## ✨ What's inside

- **Premium organizer dashboard** — overview with live stats, event cards,
  recent registrations and an activity feed.
- **5-step event creation wizard** — basics → date & venue → registration
  settings → a fully functional **form builder** → review & publish.
- **Public marketing site** + event discovery (`/explore`) and public event
  pages (`/events/:slug`).
- **Registration flow** with dynamic forms, validation, duplicate-registration
  and capacity/waitlist handling.
- **Digital QR tickets** (`/ticket/:token`) — a beautiful, printable,
  downloadable event pass. The QR encodes an opaque verification token only — no
  participant data is exposed.
- **QR check-in scanner** (`/dashboard/events/:id/check-in`) — camera scanning
  (html5-qrcode) + manual entry fallback, with full `VALID` /
  `ALREADY CHECKED IN` / `INVALID` / `WRONG EVENT` / `CANCELLED` logic and a
  duplicate-check-in safeguard.
- **Participant management** — search, filter, sort, pagination, multi-select,
  CSV export and a detail drawer with manual check-in.
- **Analytics** — registrations over time, check-ins over time and an attendance
  donut (Recharts), with date-range filter and CSV export.
- Responsive across desktop, tablet and mobile; emerald + charcoal design
  system; empty states, skeletons, toasts and confirmation dialogs throughout.

## 🧱 Tech stack

Vite · React 18 · TypeScript · Tailwind CSS · shadcn-style UI (Radix) ·
lucide-react · Supabase (auth + Postgres) · qrcode.react · html5-qrcode ·
Recharts.

## 🚀 Getting started

```bash
npm install
npm run dev
```

Open http://localhost:5173.

### Demo mode (default)

With no Supabase credentials configured, Haziri runs in **demo mode**: all data
is persisted to the browser's `localStorage` (clearly labelled — it is *not*
sent to any backend) and seeded with realistic Pakistani demo data:

- 3 events — CodeSprint Pakistan 2026 (Karachi), Designverse UI/UX Workshop
  (Lahore), TechConnect University Summit (Islamabad).
- Hundreds of participants with real-looking names and universities
  (FAST-NUCES, NED, IBA, LUMS, COMSATS, UET…), tickets and check-ins.

Sign in with the one-click **"Explore the demo organizer"** button, or:

- Email: `demo@haziri.app`
- Password: `haziri123`

Reset the seeded data any time from **Settings → Reset demo data**.

### Live mode (Supabase)

1. Create a Supabase project.
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor. It creates
   all tables, indexes, Row Level Security policies and the `SECURITY DEFINER`
   functions that protect registration, ticket lookup and check-in writes.
3. Copy `.env.example` to `.env` and fill in:

   ```
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   ```

4. `npm run dev`. Haziri now reads and writes real Postgres data.

> The service-role key is never used in the frontend. Public registration,
> ticket lookup and check-in all go through server-side Postgres functions.

## 🗺️ Key routes

| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/explore` | Public event discovery |
| `/events/:slug` | Public event page |
| `/events/:slug/register` | Registration form |
| `/ticket/:token` | Digital QR ticket |
| `/dashboard` | Organizer overview |
| `/dashboard/events/create` | Event wizard |
| `/dashboard/events/:id` | Event management (overview / participants / check-in / analytics / edit) |

## 📦 Scripts

```bash
npm run dev        # start dev server
npm run build      # typecheck + production build
npm run preview    # preview the production build
npm run typecheck  # type-check only
```

## 📝 Notes

- The **demo (localStorage)** path is fully implemented and verified end-to-end.
- The **Supabase** adapter + schema are implemented to the same interface and
  follow the security model above; connect a project and run the schema to go
  live.
