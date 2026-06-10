# Production Deployment Guide

This project deploys as:

- **Frontend** (Vite static build) → Hostinger `public_html/`
- **Backend** (PHP API) → Hostinger subdomain `api.jcijakartatracker.com` (or wherever PHP is hosted)
- **Database** → Hostinger MySQL (`jcix8225_jci`)

---

## 1. Database migration (one-time, BEFORE uploading new frontend)

Run this on the production MySQL via phpMyAdmin → Import, or CLI:

```bash
mysql -u jcix8225_jciadmin -p jcix8225_jci < server/migrations/2026-05-11-points-and-submitted-by-id.sql
```

This adds:
- `lpjReports.submittedById` CHAR(36) (LPJ creator id, for ownership checks)
- `projects.points` INT DEFAULT 1
- `tasks.points` INT DEFAULT 1
- Backfills existing rows: EVP*=2, President=2, others=1; submittedById matched from name

⚠️ **Run only ONCE**. Re-running fails because `ADD COLUMN` rejects duplicate columns.

After import, verify with:

```sql
SELECT division, points, COUNT(*) FROM projects GROUP BY division, points;
SELECT division, points, COUNT(*) FROM tasks    GROUP BY division, points;
SELECT submittedBy, submittedById FROM lpjReports;
```

---

## 2. PHP API upload

Upload **everything in `php-api/`** to the directory serving `api.jcijakartatracker.com`.

Files to upload:
- `index.php` — request router (updated with bulk endpoint, strict mode, datetime coerce)
- `config.php` — copy from `config.example.php`, fill in **production** DB credentials:

  ```php
  return [
      'db_host' => 'localhost',
      'db_port' => 3306,
      'db_name' => 'jcix8225_jci',
      'db_user' => 'jcix8225_jciadmin',
      'db_password' => '<actual prod password>',
      'cors_origin' => 'https://jcijakartatracker.com',
      'upload_max_bytes' => 10485760,
  ];
  ```

- (optional) `.htaccess` to route everything to `index.php` if not already present.

Make sure `php-api/uploads/` directory is **writable** by PHP (chmod 755 or 775).

⚠️ **Do NOT upload** `config.example.php` if it would be public. Only `config.php` (with real creds, gitignored) and `index.php`.

### Verify PHP API after upload

```bash
curl https://api.jcijakartatracker.com/health
# expected: {"ok":true,"database":"mysql"}

curl https://api.jcijakartatracker.com/db/users | head -c 200
# expected: list of users JSON
```

---

## 3. Frontend build & upload

Build is already in `dist/` (already done). To rebuild after future changes:

```bash
npm run build
```

This reads `.env.production` automatically and inlines:
- `VITE_API_BASE_URL=https://api.jcijakartatracker.com`
- `VITE_HERCULES_OIDC_REDIRECT_URI=https://jcijakartatracker.com/auth/callback`
- `VITE_DEV_MOCK_AUTH=false` (disabled in prod)

### Upload `dist/` contents to Hostinger

Upload **the contents** of `dist/` to `public_html/` (NOT the `dist` folder itself):

```
dist/index.html        →  public_html/index.html
dist/assets/*          →  public_html/assets/*
dist/logo-jci.png      →  public_html/logo-jci.png
dist/sw.js             →  public_html/sw.js
dist/site.webmanifest  →  public_html/site.webmanifest
dist/icon/*            →  public_html/icon/*
```

### `.htaccess` for SPA routing

If not already present, add `.htaccess` at `public_html/.htaccess`:

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

Without this, `/app/projects` reload returns 404.

---

## 4. Hercules OIDC dashboard (one-time)

Confirm `https://jcijakartatracker.com/auth/callback` is registered as an **allowed redirect URI** for the client `sfTpinKztBMspmxzXeueNfXPzGZpEAFv`.

Without this, login redirects to an error page.

---

## 5. Smoke test after deployment

| Test | Expected |
|---|---|
| Open `https://jcijakartatracker.com` | Landing page loads |
| Click "Login" | Redirects to Hercules → after login → back to `/auth/callback` → redirects to `/app` |
| Open `/app` | Dashboard loads with real data |
| Edit a project → save | Toast "Project updated", row updated |
| Edit a task → toggle LPJ | Saves correctly |
| Open KPI → Member Leaderboard | Shows points column, sorted by pointsEarned |
| Submit a survey (non-admin) | Works |
| Try delete project as non-admin | Button hidden in UI |

---

## 6. Rollback procedure

If new deploy breaks production:

1. Re-upload **previous** dist to `public_html/`.
2. Re-upload **previous** php-api/index.php (revert via git: `git checkout HEAD~N php-api/index.php`).
3. The schema changes (points, submittedById) are **additive** — old code ignores the new columns silently. No DB rollback needed.

---

## 7. Things to NOT commit / upload

- `.env`, `.env.local`, `.env.production` — contains secrets / personal mock data
- `php-api/config.php` — contains DB password
- `node_modules/`
- `uploads/` (local dev), `php-api/uploads/` (only files inside should be there in prod)
- `server/jci-production-import.sql` — full prod data dump

---

## Quick reference: what changed since last deploy

- DB: 3 new columns (`lpjReports.submittedById`, `projects.points`, `tasks.points`)
- PHP API: bulk insert endpoint, ISO datetime coercion, strict sql_mode, error sanitization
- Frontend: ErrorBoundary, ConvexError throws, role gating UI, points UI everywhere, 60+ bug fixes across 6 audit passes
