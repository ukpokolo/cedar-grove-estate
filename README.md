# Cedar Grove Estate

A Next.js App Router application for visitor passes and gate access. The frontend and server actions deploy together on Vercel. PostgreSQL stores accounts, sessions, passes, admissions, denials and account activity.

| Role | Permissions |
| --- | --- |
| Resident | Issue, share and revoke their own visitor passes |
| Hotel manager | Issue, share and revoke their own hotel guest passes |
| Gate staff | Check an entry code, record admission and view their gate activity |
| Estate admin | Create, pause, restore and reset accounts, view and revoke passes, and review gate activity |

Every entry requires a valid code. Passes remain reusable until they expire or are revoked. Pausing an issuer also suspends their passes until the account is restored. The app displays timestamps in UTC.

## Run locally

Use Node.js 24 and PostgreSQL. Install with `npm ci`, copy `.env.example` to `.env.local`, and set `DATABASE_URL`, `BETTER_AUTH_SECRET` and `ESTATE_SETUP_KEY`. Use independent random secrets of at least 32 bytes. Run `npm run dev` and open `http://localhost:3000/sign-in`.

Enter the setup key and create the first admin account. The setup screen initializes the schema and locks after successful setup. The admin can then create individual accounts. Share each temporary password with its owner, who must replace it on first sign-in. Keep the database credentials and setup key private.

## Deploy on Vercel

1. Create or import a Next.js project and connect a Postgres database, such as Neon through the Vercel Marketplace. Enable `DATABASE_URL` or `POSTGRES_URL` for Production.
2. Add independent values for `BETTER_AUTH_SECRET` and `ESTATE_SETUP_KEY` in the Production environment. If using a custom domain, set `ESTATE_HOST` to its hostname.
3. Deploy, open `/sign-in` on the production URL and create the first admin. Subsequent deployments use the same database. Set up a separate database if you want preview deployments to accept sign-in.

The earlier SQLite pitch demo used sample records. This project starts with an empty database.
