# Inventory System Frontend

React frontend for the Inventory System platform.

## Prerequisites

- Node.js 18+ recommended
- npm

## Install

```bash
npm install
```

## Run (Development)

```bash
npm run dev
```

The app runs on the Vite default port and calls the backend API configured in `src/services`.

## Build

```bash
npm run build
```

## Test

```bash
npm run test
```

## Environment Variables

Optional runtime auth controls:

- `VITE_API_BASE_URL` (required in production if backend is on a different domain, e.g. `https://your-backend.onrender.com/api`)
- `VITE_MAX_FAILED_LOGINS` (default: `3`)
- `VITE_LOGIN_LOCKOUT_MS` (default: `30000`)
- `VITE_SESSION_IDLE_TIMEOUT_MS` (default: `900000`)

Example:

```env
VITE_API_BASE_URL=https://your-backend.onrender.com/api
VITE_MAX_FAILED_LOGINS=5
VITE_LOGIN_LOCKOUT_MS=60000
VITE_SESSION_IDLE_TIMEOUT_MS=1200000
```

You can start from `frontend/.env.example` and adjust values per environment.

## UX Notes

- Responsive layout supports desktop and mobile.
- On mobile, navigation opens from a menu button.
- Inventory, reports, and settings pages are optimized for narrow screens.