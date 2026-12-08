# DécorHaus

Bilingual (English / Urdu, RTL) interior design website for a Karachi studio. Built with Next.js 16, React 19 and Prisma. Demos run on a local SQLite file; production can use PostgreSQL.

## What is included

- Marketing site: services, packages, styles, projects, areas, ideas, reviews, FAQ, guarantees, contact and partner application.
- Live pricing engine used by packages, the calculator, the 3D room designer and staff quotes.
- Booking engine with real staff calendars, time off, slot capacity, reference codes and a customer manage/reschedule/cancel page.
- 3D room designer with room, openings, furniture, style and finish controls, live BOM and shareable saved designs.
- Quotes with PDF export, customer acceptance, change orders, project conversion, milestones and payments.
- Customer portal with OTP login, designs, quotes, project progress, payment receipts and profile preferences.
- Admin dashboard for leads, bookings, availability, quotes, projects, designs, suppliers, purchases, commissions, trades, content, reviews, reports and settings.
- Owner settings for pricing versions, feature flags, contact details and integrations (WhatsApp Cloud API, Resend/SMTP email, GA4, Meta Pixel).
- Optional AI render flag/provider selection. The designer always exports a local SVG/PNG render; no external AI key is required for normal use.

## Setup

No database server is needed for the demo. The app uses a local SQLite file at `prisma/demo.db`.

```bash
npm install
npm run demo
```

That creates the demo database if needed, seeds it, and starts the app on <http://localhost:12000>.

To start from a clean demo state:

```bash
npm run demo:fresh
```

You can still copy `.env.example` to `.env` if you want to change the demo secret or integration keys. The app has safe local defaults without an `.env` file.

### Production database

The demo schema is `prisma/schema.prisma` (SQLite). The PostgreSQL schema is kept at `prisma/schema.postgres.prisma`.

```bash
# set DATABASE_URL to your PostgreSQL connection string
npm run db:prod:push
npm run db:prod:generate
npm run db:seed
npm run build
npm start
```

Run `npm run db:push` again if you switch back to the SQLite demo.

### Demo accounts

| Role | Login |
| --- | --- |
| Owner | owner@decorhaus.pk / DecorHaus#2026 |
| Designer | designer@decorhaus.pk / DecorHaus#2026 |
| Project manager | pm@decorhaus.pk / DecorHaus#2026 |
| Customer | phone 03001234567, then use the dev OTP shown in the portal |

Admin login: `/admin/login`. Customer portal: `/portal` (`/ur/portal` for Urdu).

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run demo` | Create/seed the SQLite demo DB and start Next.js on port 12000 |
| `npm run demo:fresh` | Reset the SQLite demo DB, reseed, and start |
| `npm run dev` | Start Next.js on port 12000 |
| `npm run build` | Production build |
| `npm run start` | Start the production server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Vitest unit tests |
| `npm run test:e2e` | Playwright tests |
| `npm run db:push` | Push the SQLite demo schema |
| `npm run db:seed` | Seed demo content and staff |
| `npm run db:reset` | Reset and reseed the SQLite demo database |
| `npm run db:prod:push` | Push the PostgreSQL production schema |
| `npm run db:prod:generate` | Generate the Prisma client for PostgreSQL |

## Integrations

Provider keys stay in environment variables; public IDs and sender details are saved in Admin → Settings.

- WhatsApp Cloud API: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`
- Email: `RESEND_API_KEY` or `SMTP_URL`
- AI renders: `OPENAI_API_KEY` or `STABILITY_API_KEY`
- Analytics: GA4 measurement ID and Meta Pixel ID in settings

Without keys, notifications are recorded in the database with the `log` provider and WhatsApp deep links remain available.

## Documentation

See [docs/PROGRESS.md](docs/PROGRESS.md) for phase status and acceptance checks.
