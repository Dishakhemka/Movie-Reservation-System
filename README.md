# CineBook

CineBook is an Expo mobile client with an Express, TypeScript and Prisma API. The backend user module supports registration, password hashing, login, rotating refresh tokens, protected profile lookup, and logout. PostgreSQL stores users and revocable auth sessions. Use Node.js 24 LTS (`nvm use` when using nvm); Expo SDK 58 and React Native 0.88 require Node 22.13 or newer.

## Hosted PostgreSQL setup

Create a PostgreSQL project with a managed provider such as Neon, Supabase, or Render. Enable the provider's automated backups or point-in-time recovery and retain a separate backup if the data matters. A hosted database improves availability, but no provider can promise that data is never lost.

Edit `cinebook-backend/.env` using `cinebook-backend/.env.example` as a guide. Set `DATABASE_URL` to the runtime connection URL. If the provider supplies both pooled and direct URLs, set `DIRECT_URL` to its direct URL for Prisma migrations. If it supplies only one URL, use that for `DATABASE_URL` and either copy it to `DIRECT_URL` or omit `DIRECT_URL`. Replace both JWT secrets with long random values. Keep `.env` private; it is ignored by Git. This project does not have credentials or account access to create a hosted database on your behalf.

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

The API starts on port `5000`; `GET /health` checks server availability. Database migrations create the tables. For deployment, run `npm run db:deploy` before starting the built server (`npm run build && npm start`).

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

The current mobile screens cover registration, login, profile retrieval and logout. Movie browsing and booking APIs are not wired into the mobile application yet.

## Git setup

The workspace is tracked as one repository rooted at `CineBook`. Its `origin` is `git@github-cinebook:Dishakhemka/Movie-Reservation-System.git`, using the `github-cinebook` SSH alias and the `id_ed25519_cinebook` key. Never commit `.env` files or database credentials. The frontend's original local Git metadata was preserved as a backup in `/private/tmp/cinebook-frontend-git-backup` while it was converted into the root repository.
