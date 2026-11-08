# AGENTS.md — start here

Guide for any AI agent or developer continuing this project. Read this file first, then
[docs/handover.md](docs/handover.md) for history, current status and open work.

## What this is

A Persian (RTL, Jalali calendar) platform for **کلینیک توان‌بخشی ذهن سبز** (Zehne Sabz rehabilitation /
occupational-therapy clinic, Mashhad). Live at **https://zehnesabz.com**. One codebase serves:

- the public website (SEO pages, services, team, articles/media, online booking, sensory-profile test),
- the installable app (PWA, also published on Cafe Bazaar as a TWA, package `com.zehnesabz.twa`),
- role panels for admin, secretary, therapist and patient (scheduling, clinical forms, finance, SMS, CRM).

The clinic owner and the person you will talk to is not a programmer and writes in Persian.
Answer in Persian, give exact step-by-step instructions for anything they must do outside the code,
and always end with the server update command (see "Deploy").

## Stack and layout

```
apps/api         Express 5 + TypeScript (run with tsx) + Prisma 6 + SQLite, JWT auth, node-cron jobs
apps/web         Next.js 15 App Router + React 19 + Tailwind 3 + React Query; RTL, Vazirmatn font
packages/shared  @toranj/shared: settings defaults, SMS templates, assessment/questionnaire definitions,
                 Jalali date + money helpers — imported from source by both apps (no build step)
deploy/          install.sh, update.sh, doctor.sh, pm2 ecosystem, nginx template
docs/            handover, architecture, finance, deploy, SMS, roadmap, run guide
```

The browser only talks to the web app. Next.js rewrites `/api/*` to the API (`API_URL`, default
`http://127.0.0.1:4310`), so the auth cookie (`ot_token`, HttpOnly) stays same-origin.

## Commands

```bash
pnpm install          # Node >= 20, pnpm 10
pnpm db:push          # apply prisma/schema.prisma to apps/api/data/clinic.db
pnpm db:seed          # sample data (local only)
pnpm dev              # API :4310 + web :3000
pnpm typecheck        # tsc for shared, api, web — must pass before every commit
pnpm --filter @toranj/web build   # must pass before every commit
```

Local sample logins (seed data only, never production): admin `09120000001`/`admin1234`,
secretary `09120000002`/`admin1234`, therapists `09120000003` and `09120000004`/`admin1234`,
patient `09120000010`/`OT-00001`. With `sms.provider = mock`, SMS and OTP codes print to the API log.

There is no automated test suite. Verify changes by running the API and web locally and exercising the
flow with `curl` against `localhost:4310/api/...` and Playwright screenshots (Chromium is at
`/opt/pw-browsers/chromium` in Claude cloud sessions). The web build prints `ECONNREFUSED` lines when the
API is not running; that is expected and the build still succeeds.

## Git and deploy

- Work on branch **`claude/occupational-clinic-software-t2stj6`**. It is the repository's default branch and
  the branch the production server pulls. Commit with clear messages and push to it. Do not open PRs unless asked.
- Production deploy is done by the owner on the server:

  ```bash
  bash /opt/clinic/deploy/update.sh
  ```

  It runs `git pull --ff-only`, `pnpm install --frozen-lockfile`, `pnpm db:push`, `pnpm build`, and restarts
  pm2 apps `clinic-api` and `clinic-web`. Details: [docs/deploy.md](docs/deploy.md).

## Hard rules (from the owner — do not break)

1. The server is shared with another site (**دوپینگ شیمی**: `/opt/doping`, pm2 process `doping`, nginx site
   `doping`). Never touch it, the firewall, open ports, or any other site's nginx config.
2. Never read, print or change SMS credentials (`sms.username`, `sms.password`, `sms.apiKey`) or payment
   merchant codes. Never put secrets in the repo, docs, commit messages or chat.
3. Do not delete existing website text; improve or add only.
4. Facts on the site (name, address, phone, hours, services, therapists) come from settings/DB, never invented.
   No exaggerated medical claims, fake statistics, fake reviews or sample articles.
5. Schema changes must be **additive**: `update.sh` runs `prisma db push` without `--accept-data-loss`, so a
   change that drops/renames a column, changes a type, or adds a unique constraint to an existing table will
   stop the deploy. Add nullable columns or columns with defaults, new tables, and plain indexes.
6. Run typecheck and the web build before every commit.

## Conventions you must follow

- **UI language and terms:** all UI copy is Persian. Use «مراجع» (not «بیمار») for patients and
  «توان‌بخشی» in branding. Money is integer **Toman** (`formatMoney`), dates are Jalali (`formatJalali*`,
  `toJalali`, `jalaliToDate` from `@toranj/shared`). Inputs for money use `MoneyInput`.
- **Settings live in the database**, not env vars. Add a new key to `DEFAULT_SETTINGS` in
  `packages/shared/src/constants.ts` (value, group, label, type, description). Group titles are in
  `apps/api/src/routes/settings.ts`. Keys with prefixes `clinic.`, `public.`, `schedule.`, `booking.`,
  `finance.`, `app.`, `seo.` (plus a few named keys) are exposed publicly by `getPublicSettings()` — never put
  secrets under those prefixes. Secret settings use `secret: true`.
- **One-time data changes:** value migrations go in `VALUE_MIGRATIONS` (`apps/api/src/lib/settings.ts`).
  Data migrations run at startup from `apps/api/src/index.ts` and record a hidden flag setting
  (`system.*`, stored with `secret: true` so it never shows in the settings page). See `migratePaymentGroups`
  and `ensureSensoryArticle` for the pattern.
- **API routes:** validate with zod via `validate()`, throw `badRequest/notFound/forbidden` from
  `lib/errors.ts`, record important writes with `audit()`, notify with `notifyUser/notifyRole`.
  Role guards: `requireAuth`, `requireStaff`, `requireAdminOrSecretary`, `requireRole(...)`.
- **Money:** after ANY change to invoices, debts, payments or a session's amount, call
  `rebalancePatient(patientId)`. Never allocate payments to invoices by hand. Read
  [docs/finance.md](docs/finance.md) before touching finance code.
- **SMS:** send through `sendTemplateSms(key, phone, vars)`. Templates (text, variable order for Melipayamak
  patterns) are defined in `packages/shared/src/sms.ts`. The clinic uses a Melipayamak **shared service line**:
  only approved patterns with a pattern code are delivered, and pattern text cannot contain links.
  Every automatic SMS has an on/off setting (`sms.auto*`). See [docs/sms.md](docs/sms.md).
- **Next.js:** a `page.tsx` may only export the page and Next metadata functions (no other named exports).
  Public pages build metadata with `pageMeta()` and JSON-LD helpers in `apps/web/src/lib/seo.tsx`.
- **Panel help:** when you add or change a workflow, update `apps/web/src/app/panel/help/page.tsx`
  (sections have anchors) and link to it from the screen with `<HelpLink anchor="..." />`.

## Where things are

| Area | API | Web |
|---|---|---|
| Auth, OTP | `routes/auth.ts`, `middleware/auth.ts` | `app/login`, `lib/auth.tsx`, `middleware.ts` |
| Patients | `routes/patients.ts` | `app/panel/patients`, `components/patient/*` |
| Scheduling, settlement | `routes/appointments.ts`, `routes/finance.ts` (`/settle-*`) | `app/panel/schedule`, `components/schedule/*` |
| Finance | `lib/finance.ts`, `routes/finance.ts`, `routes/payments.ts`, `lib/payment/{zibal,zarinpal}.ts` | `components/patient/FinancePanel.tsx`, `app/panel/finance/*` |
| Clinical forms | `routes/forms.ts`, `packages/shared/src/assessments.ts` | `app/panel/forms/*`, `components/forms/*` |
| Sensory-profile questionnaire | `routes/questionnaires.ts`, `lib/questionnaires.ts`, `packages/shared/src/questionnaires.ts` | `app/tests/sensory-profile`, `app/panel/questionnaires`, `app/panel/my/questionnaires`, `components/questionnaire/*` |
| SMS | `lib/sms/*`, `routes/sms.ts`, `packages/shared/src/sms.ts` | `app/panel/sms` |
| Settings | `lib/settings.ts`, `routes/settings.ts`, `packages/shared/src/constants.ts` | `app/panel/settings` |
| Website, SEO | `routes/public.ts`, `routes/services.ts`, `routes/articles.ts` | `app/page.tsx`, `app/services`, `app/team`, `app/media`, `lib/seo.tsx`, `sitemap.ts`, `robots.ts` |
| Scheduled jobs | `jobs/scheduler.ts` | — |
| Help page | — | `app/panel/help/page.tsx`, `components/help/HelpLink.tsx` |

## Docs index

- [docs/handover.md](docs/handover.md) — history, what is done, open items, external accounts
- [docs/architecture.md](docs/architecture.md) — data model, roles, every API endpoint
- [docs/finance.md](docs/finance.md) — accounting model and invariants (read before finance changes)
- [docs/deploy.md](docs/deploy.md) — production server and operations
- [docs/sms.md](docs/sms.md) — SMS provider, templates, pattern status
- [docs/roadmap.md](docs/roadmap.md) — ideas and prerequisites
- [docs/run-guide.md](docs/run-guide.md) — non-technical install guide (Persian)
