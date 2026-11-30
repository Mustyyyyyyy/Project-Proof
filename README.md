# ProjectProof

ProjectProof is a project and professional discovery platform. The repository is an npm-workspaces monorepo with a Next.js web app, an Express API, and a PostgreSQL database schema. Locally, Next.js and Express run as separate development servers. In production, the frontend and Express API are deployed in one Vercel project and share one origin.

## Requirements

- Node.js 20.20+ (Node 22 LTS recommended)
- npm 10+
- A PostgreSQL database, such as Neon

## Configure the database and secrets

In PowerShell, from the project root:

```powershell
Copy-Item .env.example apps/api/.env
```

Edit `apps/api/.env` and set:

- `DATABASE_URL` to a PostgreSQL connection string beginning with `postgresql://` or `postgres://`. Use the pooled connection for the running app.
- `DIRECT_URL` to a direct PostgreSQL connection for Prisma migrations. For a local database, both may use the same URL.
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` to separate random values of at least 32 characters.

Do not commit this file. For Neon, copy the connection strings from the Neon dashboard; typically the pooled hostname includes `-pooler`, while the direct connection does not. Keep URL values in quotes in the `.env` file if they contain query parameters.

Apply the schema and populate the development sample data:

```powershell
npm run db:generate -w apps/api
npm run db:migrate -w apps/api -- --name init
$env:SEED_DEMO_PASSWORD = "use-a-unique-local-password"
npm run db:seed -w apps/api
```

The seed command creates sample professional accounts with the password supplied in `SEED_DEMO_PASSWORD`. Use only non-production accounts and a unique password.

## Run locally

```powershell
npm install
npm run dev
```

- Web app: `http://localhost:3000`
- API health: `http://localhost:4000/api/health`

## Deploy frontend and API together on Vercel

The root `vercel.json` declares two services in one Vercel project:

- `web` (`apps/web`) serves the Next.js frontend and is public for all non-API paths.
- `api` (`apps/api`) serves the Express API. `/api/*` is publicly rewritten to this service; it is not otherwise exposed at its own root.
- `web` has a service binding to `api`, injected by Vercel as `API_SERVICE_URL` for server-side frontend requests. Do not define `API_SERVICE_URL` manually.

Import the repository as one Vercel project using the repository root as the project root so Vercel reads `vercel.json`. Configure the following environment variables for the services and deployment environments where they are needed:

| Variable | Service | Value |
| --- | --- | --- |
| `DATABASE_URL` | `api` | Neon pooled PostgreSQL URL; retain `sslmode=require`, remove `channel_binding`, and include `connect_timeout=30`, `pool_timeout=30`, `connection_limit=1`. |
| `DIRECT_URL` | `api` | Neon direct PostgreSQL URL; retain `sslmode=require` and `channel_binding=require`, and include `connect_timeout=30`, `pool_timeout=30`. |
| `JWT_ACCESS_SECRET` | `api` | Unique random secret, at least 32 characters. |
| `JWT_REFRESH_SECRET` | `api` | A different unique random secret, at least 32 characters. |
| `FRONTEND_URL` | `api` | `https://project-proof-six.vercel.app` (no trailing slash). Used for OAuth redirects and email links. |
| `CORS_ORIGIN` | `api` | `https://project-proof-six.vercel.app`. |
| `GOOGLE_CLIENT_ID` | `api` | OAuth client ID, if Google sign-in is enabled. |
| `GOOGLE_CLIENT_SECRET` | `api` | OAuth client secret, if Google sign-in is enabled. |
| `GOOGLE_CALLBACK_URL` | `api` | `https://project-proof-six.vercel.app/api/v1/auth/google/callback`; register this exact URI with Google. |
| `CLOUDINARY_CLOUD_NAME` | `api` | Cloudinary cloud name, if image uploads are enabled. |
| `CLOUDINARY_API_KEY` | `api` | Cloudinary API key with Create/Upload permission, if image uploads are enabled. |
| `CLOUDINARY_API_SECRET` | `api` | Cloudinary API secret, if image uploads are enabled. |
| `RESEND_API_KEY` | `api` | Resend API key, if email is enabled. |
| `EMAIL_FROM` | `api` | Sender address verified with Resend, e.g. `ProjectProof <noreply@your-domain.example>`. |
| `NEXT_PUBLIC_API_URL` | `web` | Leave unset or empty; browser requests use same-origin `/api/...` and the Vercel rewrite. |
| `NEXT_PUBLIC_APP_URL` | `web` and `api` | `https://project-proof-six.vercel.app`. Used as the frontend metadata base and fallback app origin. |

`API_SERVICE_URL` is injected by the `web`→`api` binding. `PORT` is provided by the runtime; do not hard-code it in Vercel settings. Set secrets in Vercel rather than committing them to the repository. Keep Production and Preview database/secret values appropriately separated.

Apply Prisma migrations against the production database before enabling registration with `npm run db:deploy -w apps/api`. The PostgreSQL database is hosted separately (for example, on Neon). The API build generates Prisma Client before compiling; the web build does not generate it, avoiding concurrent writes to the shared client during Vercel's parallel service builds. The Express `src/app.mts` entrypoint exports the API app as an explicit ES module without starting the local HTTP/Socket.IO server; Vercel serverless functions do not maintain persistent WebSocket connections. Dashboard messaging uses authenticated polling in production.

## Implemented foundation

- Public landing, discovery, project, profile, professional, opportunity, search, login, registration, and dashboard route shells.
- One-origin production routing for the Express API and Next.js frontend on Vercel using separate services, an API path rewrite, and a server-side service binding.
- PostgreSQL/Prisma schema and initial migrations.
- Password-hashed registration and login, HTTP-only access/refresh cookies, refresh-token rotation, logout, and authenticated session lookup.
- Paginated project listing and owner-authorized project create, edit, soft-delete, like, and bookmark API routes.
- PostgreSQL full-text project search plus database-backed professional, category, skill, and project matching.
- Public profiles, privacy-controlled public email, and a database-backed project creation form.
- Authenticated profile editor for professional details, public contact privacy, and profile image URLs.
- Administrator dashboard for account moderation, project visibility/removal, report review, opportunities, and categories.
- Google OAuth sign-in/sign-up and signed Cloudinary browser uploads for profile and project images.
- Dedicated dashboard project management, saved-project views, and responsive workspace navigation.
- Hire/collaboration requests, authenticated creator conversations, in-app notifications, and email notification preferences.
- Six-digit, expiring password-reset codes, welcome emails, and activity emails through Resend.
- Public About, How it works, FAQ, and Contact information pages.
- Persistent light/dark theme selection with low-motion, theme-aware ambient background animation.
- Starter Privacy, Terms, and Copyright notices; legal drafts require operator and jurisdiction review before launch.
- API input validation, security headers, CORS, and request rate limits.

Database-backed routes require a configured PostgreSQL connection and applied migrations. Google OAuth, signed image uploads, email delivery, project reports, and core administrator moderation require their provider credentials and schema migrations to be configured.

### Configure administrator access, Google sign-in, and image uploads

1. Apply the latest schema migration and regenerate Prisma Client from the project root:
   ```powershell
   npm run db:deploy -w apps/api
   npm run db:generate -w apps/api
   ```
2. Register a Google OAuth web client in Google Cloud. Add the exact callback URI `http://localhost:4000/api/v1/auth/google/callback` for local development and `https://project-proof-six.vercel.app/api/v1/auth/google/callback` for production. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, and `FRONTEND_URL` on the API service. Google OAuth cannot complete until Google Cloud has the matching callback URI.
3. Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` on the API. The API key must have **Create/Upload** permission in the Cloudinary Console; restricted keys without it are rejected with a missing `create` permission error. If you change or grant permissions to the key, update the matching key and secret in the Vercel API environment and redeploy. The secret stays server-side; the API issues short-lived signed upload parameters, and the browser uploads image files directly to Cloudinary. Profile avatars, profile covers, and project covers use the same upload flow. Supported formats are JPG, PNG, WebP, and AVIF, up to 5 MB.
4. Configure Resend with an API key and a sender address verified for your Resend account. Set `RESEND_API_KEY` and `EMAIL_FROM` in the API environment; emails cannot be delivered until these are set.
5. Create an account and promote that exact email to the first administrator from the project root:
   ```powershell
   npm run admin:promote -w apps/api -- --email=your-account@example.com
   ```
   The target account must already exist and be active. Do not expose the database connection string or promote an account you do not control.
6. Sign in with that account and open `/admin`. The API independently enforces the administrator role; changing the browser UI or calling admin endpoints directly does not grant access. The last active administrator cannot be suspended or demoted.

Administrator reports currently cover projects. Privacy and Terms pages remain draft content and should be reviewed for the operating entity and applicable jurisdiction before launch.

## Main web routes

- `/` — landing page
- `/discover` — searchable project discovery with category, popularity, view-count, and pagination controls
- `/projects/[slug]` — project case study
- `/profile/[username]` — public profile
- `/professionals` — professional directory
- `/opportunities` — opportunity listings
- `/search?q=...` — global search
- `/about` — ProjectProof mission and principles
- `/how-it-works` — creator and discovery guide
- `/faq` — common product questions
- `/contact` — current contact options and support setup note
- `/privacy`, `/terms`, `/copyright` — starter legal information; Privacy and Terms are drafts for review
- `/dashboard` — dashboard shell
- `/dashboard/projects` — manage your projects
- `/dashboard/saved` — saved projects
- `/dashboard/profile/edit` — edit your professional profile
- `/dashboard/requests` — review hire and collaboration requests
- `/dashboard/messages` — message creators after a request is accepted
- `/dashboard/notifications` — review activity and email preferences
- `/forgot-password`, `/reset-password` — request and use a password-reset code
- `/admin` — administrator overview (administrator role required)
- `/admin/users`, `/admin/projects`, `/admin/reports` — account and content moderation
- `/admin/opportunities`, `/admin/categories` — manage public discovery content
