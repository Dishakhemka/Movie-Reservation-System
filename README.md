# CineBook

CineBook is an Expo mobile client with an Express, TypeScript and Prisma API. The backend user module supports registration, password hashing, login, rotating refresh tokens, protected profile lookup, and logout. PostgreSQL stores users and revocable auth sessions. Use Node.js 24 LTS (`nvm use` when using nvm); Expo SDK 58 and React Native 0.88 require Node 22.13 or newer.

## Hosted PostgreSQL setup

Create a PostgreSQL project with a managed provider such as Neon, Supabase, or Render. Enable the provider's automated backups or point-in-time recovery and retain a separate backup if the data matters. A hosted database improves availability, but no provider can promise that data is never lost.

Edit `cinebook-backend/.env` using `cinebook-backend/.env.example` as a guide. Set `DATABASE_URL` to the runtime connection URL. If the provider supplies both pooled and direct URLs, set `DIRECT_URL` to its direct URL for Prisma migrations. If it supplies only one URL, use that for both values. This workspace's ignored `.env` is configured with the hosted connection supplied for this setup; rotate that credential in the provider dashboard and update the local file afterward. Never commit `.env` or share its connection URL.

For example, use a URL in this shape (the provider supplies the real host and credentials):

```text
postgresql://USER:PASSWORD@HOST:5432/cinebook_db?sslmode=require
```

The existing local `.env` is not a hosted PostgreSQL URL. After setting a real URL:

```bash
cd cinebook-backend
npm install
npm run db:generate
npm run db:migrate -- --name init
npm run dev
```

The API starts on port `5000`; `GET /health` checks server and database availability. For a new development database, `npm run db:migrate -- --name init` creates and applies a migration. For an already migrated hosted or production database, use `npm run db:deploy` to apply checked-in migrations. Do not use `migrate dev` against production. Seed demo catalogue data only when wanted with `npm run db:seed`. Open Prisma Studio with `npm run db:studio` after the database is reachable. Deploy by running `npm run db:deploy` before `npm run build && npm start`.

## Mobile app

In a second terminal:

```bash
cd cinebook-frontend
npm install
npm start
```

Set `EXPO_PUBLIC_API_URL` for the mobile app, for example `http://192.168.1.20:5000/api/v1` using the development computer's LAN address when testing on a physical phone. `http://localhost:5000/api/v1` is the default for a simulator or web running on the same computer. The API must be reachable from the device.

Copy `cinebook-frontend/.env.example` to `cinebook-frontend/.env` and set the URL before starting Expo. The URL is embedded in the client bundle, so it must never contain credentials or secrets.

From the workspace root, `npm run dev:backend` and `npm run dev:frontend` are shortcuts for the two development servers.

## User API

All routes are under `/api/v1`:

| Method | Path | Authentication | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | No | Create a user |
| POST | `/auth/login` | No | Sign in and issue access and refresh tokens |
| POST | `/auth/refresh` | No | Rotate a refresh token |
| POST | `/auth/logout` | Bearer access token | Revoke the current session |
| GET | `/auth/me` | Bearer access token | Return the current user's profile |

Catalogue and reservation routes are also under `/api/v1`:

| Method | Path | Authentication | Purpose |
| --- | --- | --- | --- |
| GET | `/movies` | No | List, search, and filter movies |
| GET | `/movies/now-showing` | No | Currently showing movies |
| GET | `/movies/upcoming` | No | Upcoming movies |
| GET | `/movies/:id` | No | Movie details |
| GET | `/theatres`, `/theatres/:id` | No | Theatres and screens |
| GET | `/showtimes` | No | Filter showtimes by movie, theatre, or date |
| GET | `/showtimes/:id/seats` | Bearer access token | Seat layout and availability |
| POST | `/bookings/hold` | Bearer access token | Hold available seats temporarily |
| POST | `/bookings/confirm` | Bearer access token | Confirm a held booking and create a simulated payment |
| GET | `/bookings`, `/bookings/:id` | Bearer access token | Booking history and details |
| PATCH | `/bookings/:id/cancel` | Bearer access token | Cancel an eligible booking |

The Expo client includes register/login, protected profile and logout, movie search and filters, showtimes, seat selection and temporary holds, simulated payment confirmation, QR ticket display, booking history, and cancellation. Admin catalogue management, actual payment-provider integration, email/push delivery, QR scanning/validation, and production-grade live seat updates are not implemented. Seat availability is checked from the API when the seat screen loads; it does not currently use WebSockets.

## Git setup

The workspace is tracked as one repository rooted at `CineBook`. Its `origin` is `git@github-cinebook:Dishakhemka/Movie-Reservation-System.git`, using the `github-cinebook` SSH alias and the `id_ed25519_cinebook` key. Never commit `.env` files or database credentials. The frontend's original local Git metadata was preserved as a backup in `/private/tmp/cinebook-frontend-git-backup` while it was converted into the root repository.
