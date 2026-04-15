# Inventory System

This is a client-ready web application for managing inventory operations in one place.

## Purpose

The system is designed to help teams:

- Maintain accurate inventory records
- Reduce manual paperwork and duplicate entries
- Improve visibility for decision-making

## Main Features

- Secure user login
- Inventory item management (item details and stock levels)
- Reporting support for operational review
- Export low-stock reports to CSV and PDF
- Mobile-friendly interface for phones and tablets

## Security and Audit Enhancements

### Login Protection

- Multi-key login throttling is enabled on backend (per IP, per username, and per username+IP).
- Failed attempts are rate-limited with temporary lockout to reduce brute-force risk.
- Login audit records include contextual metadata such as client IP and user agent.

### Export Audit Trail

- Every CSV/PDF export is recorded in audit events.
- Export audit metadata includes report name, format, row count, filter summary, request ID, and duration.
- Client context (IP and user-agent) is logged for export events.
- Admin audit search supports filtering by action, actor, date range, and details/context keyword.

### PDF Accountability

- PDF exports include a request ID watermark in the footer for traceability.

### Audit Event Examples

Use these as reference patterns in admin audit search:

- `LOGIN_SUCCESS` details example:
  - `username=admin role=ROLE_ADMIN clientIp=203.0.113.25 userAgent=Mozilla/5.0_(Windows_NT_10.0;_Win64;_x64)`
- `LOGIN_FAILED` details example:
  - `username=admin clientIp=203.0.113.25 userAgent=Mozilla/5.0_(Windows_NT_10.0;_Win64;_x64)`
- `REPORT_EXPORT_CSV` / `REPORT_EXPORT_PDF` details example:
  - `report=LOW_STOCK_REPORT format=PDF rows=7 requestId=exp-1713240000000-ab12cd durationMs=532 filters=Search:_soap_|_Dept:_Housekeeping_|_Qty:_Low_to_high_|_Page:_1 checksum=- clientIp=203.0.113.25 userAgent=Mozilla/5.0_(Windows_NT_10.0;_Win64;_x64)`

Tip: use the audit **details/context** filter to search by request ID, client IP, or report key.

## How to Use the System

### 1) Sign In

- Open the system URL shared by your administrator.
- Log in using your assigned username and password.

### 2) Manage Inventory

- Go to the Inventory section.
- Add new items with product details.
- Update stock quantities when items are received or used.
- Review item records regularly to prevent stock shortages.

### 3) Review Reports

- Open the Reports section.
- Filter and review inventory and stock movement information.
- Use report output for team meetings and planning.

### 4) Export Reports (CSV and PDF)

- In the Reports section, review or filter the low-stock results first.
- Select **Export CSV** to download a spreadsheet-friendly file.
- Select **Export PDF** to download a print-ready report document.
- Exports reflect the items currently shown by your active filters.

## Export File Details

### CSV Export

- Best for Excel/Google Sheets analysis and sharing raw data.
- Includes key item fields such as SKU, item name, category, on-hand quantity, and reorder level.
- Useful for stock planning, procurement follow-up, and weekly summaries.

### PDF Export

- Best for management review, presentations, and printed records.
- Includes a formatted low-stock report with report title, export date/time, and filtered inventory results.
- Useful for operational briefings and audit-ready reporting snapshots.

## When to Use Each Export Type

- Use **CSV** when you need to sort, filter, or calculate in spreadsheet tools.
- Use **PDF** when you need a clean, fixed-format report for sharing or printing.

## Recommended Daily Workflow

- Start of day: review urgent low-stock items.
- During operations: update stock changes in real time.
- End of day: verify critical stock levels and recent transactions.

## User Roles

- Standard users can perform day-to-day inventory updates.
- Authorized users can access broader administration and oversight functions.

## Handover Notes

- The system is ready for client turnover and operational use.
- User accounts and access rights should be managed by the client administrator.
- Data should be backed up regularly based on the client IT policy.

## Support and Maintenance

For future enhancements, issue fixes, or support requests, contact the implementation/maintenance team assigned to your project.

## Deployment (Vercel + Render)

Use this setup to host frontend on Vercel and backend on Render.

### 1) Deploy Backend on Render

- Create a new **Web Service** from this repository.
- Use `backend` as Root Directory.
- Build command: `mvn -DskipTests clean package`
- Start command: `java -jar target/*.jar`
- Runtime: Java 17

Set these environment variables in Render:

- `APP_JWT_SECRET` (required)
- `SPRING_DATASOURCE_URL` (required)
- `SPRING_DATASOURCE_USERNAME` (required)
- `SPRING_DATASOURCE_PASSWORD` (required)
- `APP_AUTH_CORS_ALLOWED_ORIGINS` = your Vercel URL (for example `https://your-app.vercel.app`)
- `APP_AUTH_COOKIES_SECURE=true`
- `APP_AUTH_COOKIES_SAME_SITE=None`
- `APP_ADMIN_SEED_ENABLED=false` (recommended in production)

You can copy starter values from `backend/.env.example`.

After deploy, copy your backend public URL (for example `https://inventory-system-backend.onrender.com`).

### 2) Deploy Frontend on Vercel

- Import the same repository in Vercel.
- Set **Root Directory** to `frontend`.
- Framework preset: Vite.
- Build command: `npm run build`
- Output directory: `dist`

Set frontend environment variable:

- `VITE_API_BASE_URL=https://<your-render-backend-domain>/api`

You can copy starter values from `frontend/.env.example`.

Redeploy after saving the variable.

### 3) Final Validation

- Open frontend URL on Vercel and test login.
- Confirm browser network calls go to your Render domain under `/api/...`.
- Verify cookies are set as Secure and cross-site requests succeed.

## Required Backend Environment Variables

Set these before starting the backend:

- `APP_JWT_SECRET` (base64-encoded signing key, required)
- `APP_ADMIN_SEED_ENABLED` (`true` or `false`, defaults to `false`)
- `APP_ADMIN_USERNAME` (required only when seeding is enabled)
- `APP_ADMIN_PASSWORD` (required only when seeding is enabled)
- `APP_AUTH_CORS_ALLOWED_ORIGINS` (comma-separated explicit origins allowed to send credentials, e.g. `https://app.example.com,https://admin.example.com`)
- `APP_AUTH_CORS_ALLOWED_ORIGIN_PATTERNS` (optional pattern-based origins, useful for local dev like `http://localhost:*`)
- `APP_AUTH_COOKIES_ACCESS_NAME` (optional custom access-cookie name per deployment/site)
- `APP_AUTH_COOKIES_REFRESH_NAME` (optional custom refresh-cookie name per deployment/site)
- `APP_AUTH_COOKIES_SECURE` (`true` in production HTTPS environments)
- `APP_AUTH_COOKIES_SAME_SITE` (`Lax`, `Strict`, or `None`; use `None` only for cross-site clients)
- `APP_AUTH_COOKIES_DOMAIN` (optional shared parent domain like `.example.com` for multi-subdomain auth)
- `APP_AUTH_MAX_FAILED_LOGINS` (optional backend lock threshold for failed login attempts; defaults to `5`)
- `APP_AUTH_LOCKOUT_MS` (optional backend lock duration in milliseconds; defaults to `60000`)

Note: local development has a fallback JWT secret to simplify startup, but production must always provide `APP_JWT_SECRET`.

### Production Recommended Values

| Variable | Recommended Value | Notes |
| --- | --- | --- |
| `APP_AUTH_COOKIES_SECURE` | `true` | Required for HTTPS deployments and `SameSite=None` cookies. |
| `APP_AUTH_COOKIES_SAME_SITE` | `None` | Use for cross-site frontend/backend domains (Vercel + Render). |
| `APP_AUTH_MAX_FAILED_LOGINS` | `5` | Lower value increases lock sensitivity; tune per security policy. |
| `APP_AUTH_LOCKOUT_MS` | `60000` | 60s temporary lockout after threshold failures. |
| `APP_AUTH_CORS_ALLOWED_ORIGINS` | `https://<your-vercel-domain>` | Use explicit origins only; avoid wildcard values. |
| `APP_ADMIN_SEED_ENABLED` | `false` | Keep disabled in production after initial setup. |

## Operations Runbook: JWT Secret Rotation

Use this runbook for secure JWT secret turnover in staging/production.

### 1) Generate a New Secret (PowerShell)

```powershell
$bytes = New-Object byte[] 64
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```

Copy the output value as your new `APP_JWT_SECRET`.

### 2) Update Runtime Environment

Set/update environment variable in your deployment platform:

```env
APP_JWT_SECRET=<new_base64_secret>
```

Do not commit JWT secrets to source control.

### 3) Restart/Redeploy Backend

Restart backend service so the new secret is loaded at startup.

### 4) Validate After Rotation

Confirm application behavior after restart:

- Backend starts without JWT configuration errors.
- Login succeeds with valid credentials.
- Authenticated API requests return expected role-based results.

### 5) Expected Session Impact

- Existing access/refresh tokens signed with old secret become invalid.
- Users will need to log in again after rotation.

### 6) Recommended Rotation Policy

- Rotate at least quarterly.
- Rotate immediately after credential leak/security incident.
- Restrict secret update permissions to designated operators only.

## Pre-Go-Live Checklist

Use this checklist before promoting to production.

### Infrastructure and Data

- Verify latest database backup completed successfully.
- Verify restore procedure is tested on non-production environment.
- Confirm database connection targets the correct production schema.

### Environment Validation

- `APP_JWT_SECRET` is set and not blank.
- `APP_ADMIN_SEED_ENABLED=false` in production.
- `APP_AUTH_COOKIES_SECURE=true` when served over HTTPS.
- `APP_AUTH_COOKIES_SAME_SITE` set appropriately for your client deployment model.
- `APP_AUTH_CORS_ALLOWED_ORIGINS` uses explicit origins only (no wildcard).
- `APP_AUTH_CORS_ALLOWED_ORIGIN_PATTERNS` should be empty in production unless intentionally needed.
- If `APP_AUTH_COOKIES_SAME_SITE=None`, confirm `APP_AUTH_COOKIES_SECURE=true`.
- `APP_AUTH_MAX_FAILED_LOGINS` and `APP_AUTH_LOCKOUT_MS` are set to intended security policy.
- No credentials/secrets are hardcoded in repository files.

### Security Posture

- Confirm no default admin credentials are active.
- Confirm least-privilege access for deployment/runtime secrets.
- Verify admin-only endpoints are accessible only by admin users.

### Application Smoke Tests

- Login/logout works for admin and standard user.
- Inventory CRUD works with expected role restrictions.
- Transaction create flow updates stock quantities correctly.
- Report exports (CSV/PDF) complete successfully.
- Audit events are visible for admin and include login/export actions.

### Operational Readiness

- Monitoring/logging is enabled for backend and frontend runtime errors.
- On-call/support contact and rollback owner are assigned.
- Rollback steps are documented and validated.
