# DécorHaus build progress

Last updated: 7 December 2026

## Phase status

| Phase | Status | Delivered |
| --- | --- | --- |
| 1. Foundation, bilingual shell and data model | Complete | Next.js 16 app, Prisma schema (SQLite demo, PostgreSQL production), seed data, English/Urdu locales, RTL layout, Nastaliq display font, locale-aware header/footer, metadata and language switch |
| 2. Public marketing content | Complete | Home, services, packages, styles, projects, service areas, ideas, reviews, FAQ, about, process, guarantees, terms, privacy, refunds, partners and contact |
| 3. Pricing and estimator engine | Complete | Versioned pricing settings, live room calculator, package cards, add-ons, design fees, project management tiers, travel fee and quote snapshots |
| 4. Availability and booking | Complete | Real staff calendars, weekday availability, time off, slot capacity, booking API, duplicate protection, reference codes, WhatsApp/email confirmations, manage/reschedule/cancel page |
| 5. Design tools and BOM | Complete | 3D room designer with room, openings, furniture, style and finish controls; live estimate; bill of materials; saved/shareable designs; HD render export; portal approval and change requests |
| 6. Quotes, projects and customer portal | Complete | Staff quote builder, PDF export, status workflow, customer acceptance, change orders, quote-to-project conversion, milestones, progress updates, payment receipts, OTP portal login and profile preferences |
| 7. Admin, payments and integrations | Complete | Admin dashboard for leads, bookings, availability, quotes, projects, designs, suppliers, purchases, commissions, trades, content, reviews, reports and owner settings; manual payment recording/verification; report CSV export; WhatsApp Cloud API, Resend/SMTP email, GA4 and Meta Pixel settings |

## Acceptance checks performed

### Build and static checks

- `npm run typecheck` passes.
- `npm run build` passes and lists all public, admin and API routes.
- `npm test` passes 16/16 unit tests.
- `npm run lint` reports 0 errors (25 pre-existing `<img>`/unused-import warnings).
- `npm run db:push` and `npm run db:seed` complete cleanly on SQLite.
- `npm run typecheck`, `npm test` and `npm run build` pass with the SQLite client.

### Public and bilingual routes

English and Urdu routes return 200 for home, services, design, pricing, packages, projects, styles, how-it-works, about, areas, ideas, FAQ, reviews, partners, contact, terms, privacy, guarantee, refunds and portal.

- Urdu pages use `dir="rtl"` and the Nastaliq display font for headings.
- Locale switch preserves the current page where a localized route exists.
- Phone numbers and reference codes remain LTR inside RTL layouts.

### Pricing

- The same pricing engine supplies package cards, calculator, 3D designer and staff quote builder.
- Changing pricing in Admin → Settings creates a new version; existing quotes keep their snapshot.
- Add-ons, design fee, project management fee, travel fee and milestone split are included.

### Booking

- `/api/availability?date=YYYY-MM-DD` returns open slots with remaining capacity.
- Past and out-of-range dates return an error.
- Creating a booking assigns a free staff member and a `DH-YYYY-NNNN` reference.
- Confirmation records WhatsApp and email notifications (log provider when no keys are set).
- `/booking/[ref]` supports lookup, reschedule and cancel.
- Rescheduling excludes the current booking when checking staff availability.

### Design tools

- `/design` renders the 3D room, live estimate and BOM.
- Saving a design while signed in links it to the customer; anonymous saves return a private share token.
- `/design/s/[token]` opens the shared design.
- HD render upload creates a render record and file.
- Portal actions approve a design or request a change and record a comment.

### Quotes, projects and portal

- Staff can create a draft quote from a lead, export PDF, change status and convert it to a project.
- Customer quote acceptance records the accepting name, creates/links the project and generates milestones.
- Change orders can be added by staff and accepted or declined by the customer.
- Portal shows the customer's designs, quotes, active project, milestones, updates and payments.
- OTP login works for the seeded customer `03001234567`; the development code is returned only outside production.

### Admin and integrations

- Admin routes return 200: dashboard, leads, bookings, availability, quotes, projects, designs, suppliers, purchases, commissions, trades, content, reviews, reports and settings.
- Owner-only settings cover contact details, guarantees, payment terms, pricing versions and feature flags.
- Integration settings store WhatsApp number/template, email provider/from address, GA4 ID, Meta Pixel ID and AI render provider.
- GA4 and Meta Pixel scripts render only when valid IDs are saved.
- Report CSV export is available at `/api/admin/reports/export`.
- Audit log entries are written for sensitive staff actions.

## Operational notes

- Demo mode uses `prisma/demo.db`; no PostgreSQL server or `.env` file is required. Run `npm run demo:fresh` to reset it.
- Production uses `prisma/schema.postgres.prisma` and a PostgreSQL `DATABASE_URL`.
- Provider secrets are environment variables, not database fields. See `.env.example`.
- With no WhatsApp or email keys, notifications are stored with the `log` provider so the flow stays testable.
- The designer's **Real home** tab shows bundled photo-real concept references for the lounge, bedroom and kitchen, with a full-size lightbox. These are static AI-generated demo assets in `public/illustrations/`, not live provider calls, and the UI labels them as concepts.
- AI photo-real renders are optional and off by default. The designer always produces a local SVG/PNG render. The owner can select an AI provider and enable the flag; a live provider call needs the matching key and endpoint before launch.
- Online card acquiring is not bundled. Payments are recorded manually and verified by staff; the online-payments flag is available for an owner-supplied gateway.
