# Production deployment and operations

No credentials are stored in this repository. The owner holds server access, panel admin login, SMS and
payment credentials, and the Android signing key.

## Server

| Item | Value |
|---|---|
| Host | VPS, public IP `82.115.8.170`, Ubuntu |
| Domain | `zehnesabz.com` (DNS on **Cloudflare**; `www` redirects to apex in `apps/web/src/middleware.ts`) |
| Code | `/opt/clinic` (git clone of this repo, branch `claude/occupational-clinic-software-t2stj6`) |
| Processes (pm2) | `clinic-api` (port 4310, bound to 127.0.0.1) and `clinic-web` (port 3000) — `deploy/ecosystem.config.cjs` |
| Web server | nginx site for the clinic proxies to :3000 (`deploy/nginx.conf.template`, `client_max_body_size 120m`), HTTPS by certbot |
| Database | SQLite `apps/api/data/clinic.db` |
| Uploads | `apps/api/uploads` (served at `/uploads`) |
| Backups | `apps/api/backups` — nightly 03:00 job + «بکاپ الان» in settings |
| ffmpeg | Converts phone videos (HEVC) to H.264 after upload (`apps/api/src/lib/video.ts`); installed by `update.sh` if missing |
| Timezone | `TZ=Asia/Tehran` (set in pm2 env and `apps/api/src/index.ts`) |
| Logs | `/root/.pm2/logs/clinic-api-*.log`, `clinic-web-*.log` |

**Shared server.** The same VPS runs an unrelated site («دوپینگ شیمی»: `/opt/doping`, pm2 process `doping`,
nginx site `doping`). Never modify it, the firewall (ufw), ports, or any nginx config other than the clinic's.

## Routine update

The owner runs, after you push:

```bash
bash /opt/clinic/deploy/update.sh
```

`update.sh`: `git pull --ff-only` → `pnpm install --frozen-lockfile` → `pnpm db:push` → `pnpm build` →
recreate pm2 apps → `pm2 save`. Because `db:push` runs without `--accept-data-loss`, only additive schema changes
deploy cleanly (see AGENTS.md hard rule 5). Startup tasks in `apps/api/src/index.ts` (default settings, SMS
templates, service pages, one-time migrations) run automatically when `clinic-api` starts.

Next.js caches public data for up to 60 s (`revalidate: 60`), so settings changes can take a minute to show on
public pages.

## Diagnostics

```bash
bash /opt/clinic/deploy/doctor.sh                                   # git, pm2, ports, health, nginx, logs
cd /opt/clinic && pnpm --filter @toranj/api set-setting <key> [value]  # read or set one setting from the shell
```

`GET /api/health` answers on both `127.0.0.1:4310` and through the web proxy.

## First install (new server)

`bash deploy/install.sh [domain]` installs Node 20, pnpm, pm2, nginx, certbot, clones the repo, builds and
starts everything (details in [run-guide.md](run-guide.md)). Not needed for the current server.

## External services connected to the site

| Service | Purpose | Where configured |
|---|---|---|
| Melipayamak (shared service line) | all SMS; patterns must be approved | panel → تنظیمات ← پیامک, پیامک ← الگوها |
| Zibal | online payment (Zarinpal code also kept) | panel → تنظیمات ← درگاه پرداخت; server IP registered in Zibal panel |
| eNamad | trust seal; verified via email to info@ | badge code in تنظیمات ← سایت عمومی |
| Cloudflare | DNS + Email Routing (`info@zehnesabz.com` → owner's Gmail) | Cloudflare dashboard |
| Google Search Console / Bing | SEO verification meta tags | تنظیمات ← سئو |
| Cafe Bazaar | Android app (TWA built with PWABuilder, package `com.zehnesabz.twa`) | Bazaar developer panel; assetlinks from تنظیمات ← اپلیکیشن |

The Android app is a thin wrapper around the website, so web changes reach it without a new build. A new
APK is only needed for icon/name/package changes, and it must be signed with the same keystore (owned by the
clinic, from the original PWABuilder package; SHA-256 fingerprint starts `4F:DB:90:B0`). Version code must
increase with every Bazaar release.
