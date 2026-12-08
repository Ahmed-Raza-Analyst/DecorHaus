<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project notes

- Next.js 16 app on port 12000. Demo uses SQLite at `prisma/demo.db`; no database server is needed.
- `npm run demo` creates/seeds the demo DB and starts the app. `npm run demo:fresh` resets it. Production schema: `prisma/schema.postgres.prisma`.
- Checks: `npm run typecheck`, `npm test`, `npm run build`. Lint currently has warnings but no errors.
- Admin login: owner@decorhaus.pk / DecorHaus#2026. Demo customer OTP phone: 03001234567.
- Notifications use `src/lib/notifications.ts`; provider keys are env vars, public IDs are in Admin → Settings.
- The designer's Real home tab uses static AI-generated concept images in `public/illustrations/photo-*.jpg`; keep the concept label and do not present them as project photos.
