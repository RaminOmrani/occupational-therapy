# Handover: history, status and open work

Last updated: 2026-12-06. Keep this file current when you finish a piece of work (add to "Status" and
"Open items"). Read [AGENTS.md](../AGENTS.md) first for rules and conventions.

## The clinic (facts used on the site — keep them in sync with settings)

- Name: «کلینیک توان‌بخشی ذهن سبز 💚» (setting `clinic.name`), city Mashhad.
- Address, phone, license number, therapists, services and hours are all stored in settings / DB and edited by the
  owner in the panel. Do not hard-code or invent them.
- Domain: https://zehnesabz.com. Owner communicates in Persian and is not a developer.

## How the work was done

The whole platform was built in one long Claude Code session (Sept–Nov 2026) on branch
`claude/occupational-clinic-software-t2stj6`, with the owner testing on production after each push.
Each commit message describes its change in detail; `git log` is the best changelog.

Timeline (by commit date):

| Date | Work |
|---|---|
| 09-06/07 | Scaffold; role panels; scheduler; clinical forms; finance; SMS/CRM; patient app; online booking; messaging; surveys; consent; Zarinpal; reports; backups; one-command deploy (pm2 + nginx + certbot) |
| 09-13 | Melipayamak shared-line support (pattern arg order, API key); photo uploads; PWA; APK upload from panel |
| 09-19 | Rebrand to «توان‌بخشی», «مراجع» wording; day-close settlement; grouped SMS; privacy page; Bazaar assetlinks; media section with TipTap editor; recurring appointments; waitlist; auto debt reminders |
| 09-29 | Day-close editing; therapist earnings; misc cash entries; assessment sessions; brand refresh (logo, forest-green/gold); full SEO (service/team pages, JSON-LD, sitemap, panel SEO fields); admin can also be a therapist |
| 10-04 | Patient debts + high-debt SMS; therapist case stats; new logo icons; Sensory Profile 2 questionnaire (approval flow, public test, analysis) |
| 10-17 | Domain verification (meta/file from panel) and eNamad badge |
| 10-24/25 | Zibal gateway; one-receipt payments + rebalancing; actual session amount = karkard; credit (prepayment); panel help page; staff redirect after online payment |
| 11-08 | Handover docs (AGENTS.md, docs/*) |
| 11-30 | Free PDF «ادراک دیداری — بخش تشخیص تفاوت‌ها» (cover + 32 worksheets: 8 for 2–3, 6 for 3–4, 18 for 4+) at `/downloads/zehnesabz-tafavot.pdf`, site section «ادراک دیداری» `/visual-perception` with sub-page «تشخیص تفاوت‌ها» `/visual-perception/differences`; `/tamrin` is a permanent short-link redirect for the Instagram smart-DM; phone number required before download (panel «دانلودکنندگان فایل‌ها») |
| 12-02 | Family screening (per the clinic's voice notes): `SENSORY_PROFILE_2_VISUAL` = visual section only (items 9–15, 15 not in raw score), page `/tests/visual-screening`, `/azmoon` (temporary redirect) points there. Phone first (`POST /questionnaires/start/:type`, status `STARTED`, panel tab «نیمه‌کاره در سایت»). Guests see NO scores: only a normal message (bands much less / less / typical — clinic decision: "a typical child is like this") or «نیاز به بررسی دقیق‌تر» (bands more / much more; visual ≥ 18); message texts editable in settings `screening.*` (group «پرسشنامه و آزمون») — `screeningOutcome` / `SCREENING_MESSAGES` in shared; same text by SMS templates `screening_typical` / `screening_refer` (toggle `sms.autoScreening`, needs Melipayamak pattern codes). Bands from the clinic cut-off table (`norms`); items 15 and 86 excluded from section raw scores. The full 86-item test works the same way |
| 12-06 | Section «یکپارچگی حسی» `/sensory-integration` with topic pages `/sensory-integration/<slug>` (topics in `apps/web/src/lib/sensoryTopics.ts`; first: «حس عمقی» = proprioception, short link `/amighi`). A topic page lists published Articles whose `category` equals the topic's category and plays videos inline. Fixed large uploads: Next.js buffered request bodies only up to 10 MB (`experimental.middlewareClientMaxBodySize`, applies to ALL requests, not only middleware-matched ones) so video uploads > 10 MB failed; now 310mb + `proxyTimeout` 15 min, and the editor shows upload %. |
| 12-06 | Automatic video conversion (`apps/api/src/lib/video.ts`): after a media upload (and at API start for existing files) ffprobe checks the video; anything not web-safe (HEVC, 10-bit H.264, .mov/.mkv …) is re-encoded in the background with ffmpeg (libx264 veryfast crf 23, yuv420p, AAC, faststart, short side ≤ 1080, `nice -n 15`, 2 threads, one job at a time) to `<name>-web.mp4`; Article.mediaUrl rows are repointed and the original deleted. Editor polls `GET /api/uploads/media/status?url=`. Needs ffmpeg on the server: `update.sh` installs it if missing (non-fatal), `install.sh` includes it, `doctor.sh` reports it. Follow-up: some editing apps put the cover or a still image as an extra video track (browser shows the still, plays audio); the probe now picks the real track (not attached_pic/image codec, most frames) and any file with >1 video track is converted keeping only that track. |

## Status (what exists and works)

- **Website:** home, services (SEO pages from `Service`), team (`/team/<slug>`), media (articles/video/podcast/
  books), online booking, contact → CRM lead, privacy, sensory-profile test, JSON-LD, sitemap/robots, PWA.
  Target keywords: «عقیل شجاعی», «ذهن سبز», «کلینیک ذهن سبز», «کلینیک کاردرمانی (مشهد)», «کلینیک توان بخشی (مشهد)».
- **Scheduling:** daily grid per therapist, conflict checks, fix-the-day with SMS, copy day, recurring
  appointments, waitlist, assessment sessions (`kind = ASSESSMENT`), online booking approval.
- **Clinical:** intake, four assessment profiles (physical, perceptual-motor, cognitive, sensory 0–5),
  SOAP progress notes, daily performance, goals, home programs, documents, consent with signature.
- **Questionnaire (Sensory Profile 2):** new patient or assessment session → secretary approves in
  «پرسشنامه‌ها و تحلیل آزمون» → patient gets SMS (no link; says where to fill) + in-app notice → fills in panel
  or at `/tests/sensory-profile` (guests become CRM leads) → analysts (admin or `testAnalyst`) write analysis and
  can share it with the patient. Guests on the site give a phone number before starting and see only a calm outcome message (typical / needs closer review); scores and the 5 bands (clinic cut-off table) are visible to staff only. A 7-item visual-only screening exists for Instagram (`/azmoon`). Item 48 was missing from the clinic's PDF; its text was taken from the standard
  SP2 form — owner was asked to confirm.
- **Finance:** see [finance.md](finance.md). Settlement with actual amount, debts, credit, receipts, daily close
  (edit/delete receipts, misc cash entries), therapist earnings, high-debt alert (6,000,000 Toman default),
  Zibal online payment, card-to-card claims, wallet, invoices/statements.
- **SMS:** Melipayamak shared line; every automatic SMS has a toggle; templates and pattern codes in panel.
- **Admin:** users (therapist profile, public slug, credentials, analyst flag), settings for everything,
  audit log, backups, management reports, help page.
- **Free downloads (lead capture):** the worksheet PDF is NOT in `public/`; it lives in `apps/api/assets/downloads/` and is served by `GET /api/public/downloads/<key>/file?t=<id>` only after the visitor submits a phone number on the page (`components/downloads/DownloadGate.tsx`). Phones are stored in `ResourceDownload` and listed in panel → «دانلودکنندگان فایل‌ها» (`/panel/downloads`: search, CSV export, «افزودن به لیدها»). To add a file: put it in `apps/api/assets/downloads`, add a key in `apps/api/src/lib/resources.ts`, and use `<DownloadGate resource="key" />` on a page. Site section: `/visual-perception` (hub; add new parts to its `parts` list) → `/visual-perception/differences`; `/tamrin` redirects there (Instagram link). The PDF was built from the owner's images with an HTML→Chromium script; to change it, replace the file keeping the same name.
- **Android:** Cafe Bazaar app `com.zehnesabz.twa` (TWA via PWABuilder). Web changes reach it automatically.

## Open items (as of the last session)

1. **Melipayamak patterns** 539913 (multi-appointment fix), 539915 (no-show), 550600 (high debt) and
   550906 (questionnaire) were returned with «نیاز به ویرایش — متغیر را مشخص کنید». The owner was given a
   message for support describing each variable. After approval, the owner must enter each pattern code in
   panel → پیامک ← الگوها. If support rejects the multi-value `{2}` list in 539913, split it into separate
   variables (template `appointment_fixed_multi` in `packages/shared/src/sms.ts` and the sender in
   `apps/api/src/routes/appointments.ts`).
2. **Zibal live test** — code tested with a mocked gateway and Zibal's spec (the build sandbox cannot reach
   gateway.zibal.ir). The owner was told to do one real 10,000 Toman payment from a patient's finance tab and
   check it appears as an ONLINE receipt and in the Zibal panel.
3. **Bazaar release with the new icon** — a rebuild with the same keystore was in progress; Bazaar rejected
   version code 1 as duplicate, so it must be ≥ 2. Status unknown.
4. **Owner-side SEO tasks** — therapist slugs/credentials in panel, geo coordinates, Google Search Console and
   Bing verification + sitemap submission, Google Business Profile. Status unknown.
5. **Screening (Maryam, 12-02)** — only the visual test matters for now; full/sectioned tests to be refined later. She wants new message wording (not given yet) → owner/Maryam edit it in تنظیمات ← پرسشنامه و آزمون. Item 15 question was not understood; current behaviour = asked but not counted (as in the original form).
6. **Screening SMS** — two new templates «غربالگری سایت: …» need Melipayamak pattern approval + codes in panel → پیامک ← الگوها (variable {0} = child name).
7. **Questionnaire** — owner to confirm item 48 wording; give Maryam Hosseini `testAnalyst` and re-activate
   her account if needed.
8. Optional: raise nginx upload size on the server if large media uploads fail (template already has 120m).

## Known limitations / tech debt

- No automated tests; verification is manual (curl + Playwright) — consider adding API tests for finance.
- SQLite single file; fine for one clinic. Postgres is possible by switching the Prisma provider.
- The daily close «تسویه روزانه درمانگران» card still shows collected/pending per therapist based on whether
  the patient's session invoice is paid; therapist earnings elsewhere are independent of patient payment.
- `recomputeInvoice()` in `lib/finance.ts` is legacy; new code must use `rebalancePatient()`.
- `zehnesabz-1789314805559.apk` and `zehnesabz-icon-text.png` at the repo root were uploaded by the owner
  (first APK and old icon); the APK is a public artifact, not a secret.

## Owner's preferences (keep doing this)

- Reply in Persian, step by step, with exact panel paths (e.g. «تنظیمات ← درگاه پرداخت»).
- Always finish with the update command `bash /opt/clinic/deploy/update.sh` and a summary of what the owner must
  do outside the code.
- Never ask the owner to paste passwords, merchant codes or keys into chat; they enter them in the panel.
- Do not change things beyond the request; flag risks briefly and still deliver.
