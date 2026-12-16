# Ivory Dental Studio — website + Studio OS

A premium, animation-rich dental clinic website (signature type: Anybody condensed + ultra-wide pairs with Instrument Sans; clinical blue × mint palette) built with **Next.js 16**, **Tailwind CSS v4**, **Framer Motion** and **Lenis**, plus a complete **admin panel (CRM + CMS)** that controls the entire site.

## Quick start

```bash
npm install
npm run dev
```

- Website → http://localhost:3000
- Admin → http://localhost:3000/admin
  - email: `admin@ivory.studio`
  - password: `ivory2026`

## Website highlights

| Area | What it does |
| --- | --- |
| **Intro animation** | Tooth outline draws itself, letters rise, counter 000→100, panel lifts with a curved edge. 3 styles (smile / curtain / minimal), text, duration and once-per-visit are all set from the admin. |
| **Navigation** | Desktop: a vertical left rail with icon links, tooltips, scroll-progress line, live open/closed dot and a vertical Book tab. Mobile: an app-style dock with a raised tooth-shaped Book button. Both open a full-screen vermilion menu indexed with dental (FDI) numbers. |
| **Hero (5 designs)** | Default: **Smile Orbit** (centred type, hand-drawn smile line, orbiting portraits) — its orbit language runs through the whole site and admin. Others: Bento (Apple-style tiles), Smile Reveal (before/after line follows the cursor), Cinematic (full-screen clinic + quick-book card), Smile Orbit (centred type + orbiting portraits), Dental Arch (interactive teeth). Compare them at `/designs`, preview any with `/?hero=bento` etc., and choose in Admin → Site settings → Hero & banner. |
| **Scroll effects** | Apple-style text that lights up word-by-word, a clinic image that expands to full-bleed, pinned horizontal treatment carousel (desktop) with snap carousel on touch, stacking “Your visit” cards, parallax, counters, footer wordmark rise. |
| **Smile gallery** | Drag-to-compare before / after slider (mouse, touch & keyboard). |
| **Booking wizard** | Treatment → specialist → date & time (live slot availability) → details → animated confirmation with *Add to Google Calendar*. Creates the appointment **and** the patient in the CRM. |
| **Everything else** | Doctors, technology bento with tilt, testimonial marquees, membership plans, insurance partners, FAQ, journal/blog, contact form, map, opening hours, emergency line, WhatsApp button, newsletter, SEO metadata, page-transition curtain. |

Pages: `/`, `/services`, `/services/[slug]`, `/team`, `/gallery`, `/blog`, `/blog/[slug]`, `/book`, `/contact`.

## Admin panel (Studio OS)

**CRM**
- **Dashboard**: today’s appointments, pending confirmations, leads, patients, a volume chart, status donut, top treatments, upcoming list with one-click confirm.
- **Appointments**: list or drag-and-drop **Kanban board**, filters, search, create / edit / delete.
- **Patients**: cards with visits, last and next visit, tags, notes, a visit-history timeline, and call / WhatsApp / email shortcuts.
- **Leads & inbox**: website enquiries in a drag-and-drop pipeline (new → contacted → qualified → won / lost). You can convert a lead into a patient.
- **Subscribers**: newsletter list with CSV export.

**CMS**
- **Site settings**:
  - Brand & colour theme (6 presets or your own colours)
  - Intro animation, with a live preview
  - Hero, announcement banner and philosophy statement
  - About section and booking CTA
  - Contact details and opening hours
  - Booking slots and closed days
  - Insurance partners
  - SEO and social links
  - Reset demo data
- **Homepage layout**: drag to reorder sections, and switch any section on or off.
- **Content collections**: treatments, doctors, smile gallery, testimonials, journal posts, FAQ, plans, numbers, technology and visit steps. Each one supports add, edit, duplicate, delete and drag-to-reorder. Images can be a URL (Unsplash, Figma export…) or an upload.

## Data & deployment

- **Locally** data lives in `data/db.json` (seeded automatically on first run) and uploads in `data/uploads/`. Both are git-ignored; set `DATA_DIR` to move them.
- **On Vercel** the filesystem is read-only, so when `BLOB_READ_WRITE_TOKEN` is present the same data and uploads are kept in a **private Vercel Blob store** instead. Connect a private Blob store to the project and the token is added for you. Uploaded images are served through `/uploads/<name>` (max 4 MB each).

Environment variables for production:

```
ADMIN_EMAIL=you@clinic.com
ADMIN_PASSWORD=a-strong-password
ADMIN_SECRET=a-long-random-string
NEXT_PUBLIC_SHOW_DEMO_LOGIN=false   # hide the pre-filled demo login
```

`vercel.json` pins functions to the Mumbai region (`bom1`), next to the Blob store.

### Custom domain / subdomain (e.g. Hostinger DNS)

1. Vercel → project → Settings → Domains → add `smile.yourdomain.com`.
2. In Hostinger → DNS zone of `yourdomain.com`, add a **CNAME** record: name `smile`, target `cname.vercel-dns.com` (use the exact value Vercel shows).
3. Wait for Vercel to show "Valid configuration"; HTTPS is issued automatically.

## Structure

```
src/
  app/(site)/          public website pages
  app/admin/           login + admin panel
  app/api/             public (book, contact, newsletter) + admin APIs
  components/site/     intro, navbar, sections, booking wizard
  components/admin/    admin shell, UI kit, CRM screens, CMS editors
  lib/                 types, seed content, JSON store, auth
```
