# Architecture, data model and API

## Roles

| Role | Access |
|---|---|
| `ADMIN` | everything: settings, users, services/SEO pages, deletes, audit log, questionnaire analysis |
| `SECRETARY` | scheduling and fixing the day, patients, online bookings, waitlist, leads/CRM, finance (settlement, payments, debts, receipts edit/delete, daily close), SMS, questionnaire approval, articles; clinical forms read-only |
| `THERAPIST` | own schedule and patients, own clinical forms, goals, home programs, own earnings («کارکرد من»), articles; questionnaires of own patients (all, if `User.testAnalyst`) |
| `PATIENT` | own data only: schedule, visible forms, finance and online payment, questionnaires, home programs, messages, feedback, consent |

`User.testAnalyst` grants questionnaire analysis to non-admins. A user with role `ADMIN` may also own a
`Therapist` profile (director who also treats patients).

Auth: JWT in HttpOnly cookie `ot_token` (or `Authorization: Bearer`); `attachUser` middleware loads the user on
every request; panel routes are also gated in `apps/web/src/middleware.ts` (cookie presence only — the API is
the real check). Patients log in with OTP (SMS) or password = file number.

## Data model (`apps/api/prisma/schema.prisma`)

All enums are stored as strings (allowed values in `packages/shared/src/constants.ts`).

- **User** — phone (unique login), role, avatar, `testAnalyst`; optional **Therapist** (specialty, credentials,
  licenseNo, `slug` for `/team/<slug>`, color, workDays, sessionPrice, isPublic) and/or **Patient** account link.
- **Patient** — `fileNumber` (`OT-00001`), demographics, guardian, primary therapist, tags, lead link,
  `debtAlertSentAt`.
- **Lead**, **LeadActivity** — CRM funnel `NEW → CONTACTED → INTERESTED → CONVERTED/LOST`.
- **Appointment** — time range, status `SCHEDULED → CONFIRMED → DONE / CANCELLED / NO_SHOW`, `kind`
  (`SESSION` / `ASSESSMENT`), `price` = `therapistAmount` (actual session amount, see finance.md), fix/SMS
  timestamps, invoice link, `source` (`STAFF`/`WEB`).
- **BookingRequest** — online booking from the site, approved/rejected by staff.
- **WaitlistEntry** — patients waiting for a slot; first in line gets SMS when an appointment is cancelled.
- Clinical: **IntakeForm**, **Assessment** (types `PHYSICAL`, `PERCEPTUAL_MOTOR`, `COGNITIVE`, `SENSORY`;
  items JSON, score/maxScore; templates in `packages/shared/src/assessments.ts`), **ProgressNote** (SOAP),
  **DailyPerformance**, **TreatmentGoal**, **HomeProgram**, **Document** (uploaded files).
- **QuestionnaireResponse** — patient/parent-filled questionnaires (currently Sensory Profile 2, 86 items,
  definition in `packages/shared/src/questionnaires.ts`): status `PENDING_APPROVAL → ASSIGNED → SUBMITTED →
  ANALYZED` or `DECLINED`, source `NEW_PATIENT | ASSESSMENT | STAFF | SELF | PUBLIC` (public guests start as `STARTED`), answers + computed scores
  JSON, analysis text, `shareWithPatient`, lead link for guests.
- Finance: **Invoice** (`kind` `SESSION|DEBT|INVOICE`, items JSON, discount, `paid`, status), **Payment**
  (method, reference, `groupId` receipt), **WalletTransaction**, **Discount**, **PaymentIntent** (online
  gateway attempts and manual card-to-card claims), **CashEntry** (non-patient cash in/out of the daily box).
  Rules in [finance.md](finance.md).
- **ResourceDownload** — phone (+ optional name, child age) left before downloading a free file; unique per (resource, phone), `count` of repeat downloads, optional `leadId` after «افزودن به لیدها». Files live in `apps/api/assets/downloads`, registry in `apps/api/src/lib/resources.ts`.
- Website: **Service** (SEO service pages with FAQ JSON, `slug`), **Article** (type ARTICLE/VIDEO/PODCAST/BOOK,
  HTML or markdown, optional service link), **Feedback**.
- Messaging/notifications: **Message** (patient ↔ staff), **Notification** (in-app), **SurveyToken**
  (post-session satisfaction survey), **Consent** (digital signature).
- SMS: **SmsTemplate**, **SmsLog**, **SmsCampaign**.
- System: **Setting** (all configuration; `system.*` keys are hidden flags), **Counter** (numbering),
  **AuditLog**, **OtpCode**.

## Scheduled jobs (`apps/api/src/jobs/scheduler.ts`, Asia/Tehran)

| When | Job |
|---|---|
| every minute | appointment reminders N hours before (`sms.autoReminder`) |
| 08:00 | birthday SMS (if `crm.birthdaySmsEnabled`) |
| 08:30 and 18:00 | lead follow-up notifications, tomorrow's unfixed schedule warning |
| 10:00 | automatic debt reminders before due date (`finance.autoDebtReminderDays`, 0 = off) |
| 03:00 | database + uploads backup |

## Startup tasks (`apps/api/src/index.ts`)

`ensureDefaultSettings` (+ `VALUE_MIGRATIONS`), `ensureDefaultTemplates` (SMS), `ensureServices` (service
pages from `clinic.services` and `lib/serviceDefaults.ts`), `ensureSensoryArticle` (one-time article),
`migratePaymentGroups` (one-time receipt merge + rebalance), JWT secret creation.

## API endpoints

Mounted in `apps/api/src/app.ts`. `GET /api/health` for liveness.

```
/api/auth            POST /login · POST /otp/request · POST /otp/verify · POST /logout · GET /me · POST /change-password · PATCH /profile
/api/public          GET /clinic · POST /contact · POST /feedback
/api/public/booking  GET /config · GET /slots · POST /
/api/public/survey   GET /:token · POST /:token
/api/public/downloads POST /:key (phone [+name, childAge] → download link) · GET /:key/file?t=<id>[&inline=1]
/api/downloads       GET / · GET /export.csv · POST /:id/lead · DELETE /:id (admin)   — phones captured before free-file downloads
/api/patients        GET / · GET /lookup · GET /birthdays · POST / · GET /:id · PATCH /:id · POST /:id/account · POST /:id/reset-password · DELETE /:id · GET /:id/timeline
/api/leads           GET / · POST /quick · POST / · GET /:id · PATCH /:id · POST /:id/activities · POST /:id/sms · DELETE /:id
/api/appointments    GET / · GET /mine · POST / · PATCH /:id · POST /recurring · DELETE /:id · POST /fix-day · POST /copy-day · GET /stats
/api/bookings        GET / · POST /:id/approve · POST /:id/reject
/api/waitlist        GET / · POST / · PATCH /:id · DELETE /:id
/api/forms           intake | assessments | progress | daily | goals | home-programs (CRUD) · GET /assessments/trend/:patientId · POST /home-programs/:id/complete
/api/questionnaires  POST /start/:type (public: phone → STARTED row) · POST /submit/:type (public or patient; guests get scores back) · GET /my · GET / · GET /:id · POST /send · POST /:id/approve · POST /:id/decline · POST /:id/link · PATCH /:id/analysis · DELETE /:id
/api/finance         GET /patients/:id · GET /patients/:id/statement · POST /patients/:id/debts · POST /patients/:id/debt-reminder
                     PATCH|DELETE /debts/:id · GET|POST /invoices · POST /invoices/from-sessions · GET|PATCH /invoices/:id
                     GET|POST /payments · PATCH|DELETE /payments/:id (whole receipt) · POST /wallet · GET|POST /discounts · PATCH /discounts/:id
                     GET /settle-preview/:appointmentId · POST /settle-appointment · GET /daily · POST /cash · PATCH|DELETE /cash/:id
                     GET /therapists · GET /therapists/:id · GET /report
/api/payments        GET /config · POST /start · GET /callback/:intentId (gateway) · GET /intents · POST /claim · GET /claims · POST /claims/:id/approve · POST /claims/:id/reject
/api/services        GET /public · GET /public/:slug · GET / · GET /:id · POST / · PATCH /:id · DELETE /:id
/api/articles        GET /public · GET /public/:slug · GET / · GET /:id · POST / · PATCH /:id · DELETE /:id
/api/feedback        GET / · POST / · PATCH /:id · DELETE /:id
/api/messages        GET /conversations · GET /unread · GET /mine · GET /:patientId · POST /:patientId
/api/surveys         GET /
/api/consents        GET /status/:patientId · POST /sign · GET /:id · GET /
/api/sms             GET|POST /templates · PATCH|DELETE /templates/:id · POST /templates/preview · GET /status · GET /logs · POST /send · POST /recipients · POST|GET /campaigns
/api/settings        GET /public · GET / · PUT / · POST /sms-test
/api/users           GET /therapists · GET / · POST / · PATCH /:id · DELETE /:id · GET /audit
/api/dashboard       GET /
/api/reports         GET /management
/api/notifications   GET / · POST /read-all · POST /:id/read
/api/backups         GET / · POST / · GET /:file · DELETE /:file
/api/uploads         POST / · POST /avatar · POST /apk · POST /media (videos auto-converted to H.264) · GET /media/status · POST /patients/:id/documents
/api                 GET /patients/:id/documents · DELETE /documents/:id
```

List filters use query strings such as `q`, `status`, `therapistId`, `patientId`, `from`, `to`, `type`, `page`.

## Web app highlights (`apps/web/src`)

- Public: `/`, `/services`, `/services/[slug]`, `/team`, `/team/[slug]`, `/media`, `/media/[slug]`, `/book`,
  `/visual-perception`, `/visual-perception/differences` (+ `/tamrin` redirect), `/sensory-integration`, `/sensory-integration/[topic]` (+ `/amighi` redirect), `/tests/visual-screening` (+ `/azmoon` redirect), `/contact`, `/about`, `/app`, `/privacy`, `/tests/sensory-profile`, `/survey/[token]`, `/offline`.
- SEO: `lib/seo.tsx` (metadata, canonical, JSON-LD: MedicalClinic, WebSite, Breadcrumb, MedicalTherapy, FAQ,
  Person, Article), `sitemap.ts`, `robots.ts`; verification meta tags and files from SEO settings
  (`seo.verificationMeta`, `seo.verificationFiles`, served by middleware → `app/verify-file/[name]`).
- PWA: `public/manifest.json`, `public/sw.js` (bump `VERSION` when shell assets change), icons in
  `public/icons` and `public/brand` (generated from `public/brand/logo-mark.png`).
- `/.well-known/assetlinks.json` is generated from setting `app.assetlinks` and auto-adds the Cafe Bazaar
  `cafebazaar_twa` entry.
- Panel: `app/panel/*`, navigation per role in `lib/nav.ts`, help page `app/panel/help`.
