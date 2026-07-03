# Flightwatch

Flightwatch is a full-stack MVP for tracking flexible-date flight prices. A user defines an availability window, trip duration range, and flight preferences; the app generates every valid round-trip date pair, scans realistic mock fares, stores daily best-price snapshots, and logs an alert when a new qualifying low appears.

## Architecture

- Next.js App Router renders the landing page, dashboard, watch creation form, watch details, and settings.
- Prisma models PostgreSQL tables for users, watches, date pairs, observed offers, daily snapshots, and alerts.
- A provider abstraction isolates flight search. The MVP uses `MockFlightSearchProvider`; an Amadeus adapter hook is stubbed behind environment variables.
- `runPriceCheckForWatch(watchId)` performs the scan workflow: load date pairs, search offers, filter constraints, save offers, create snapshots, compare lows, and create alert records.
- Scheduled scanning is exposed through `POST /api/jobs/daily-price-check` and protected by `CRON_SECRET`.

## Tech Stack

Next.js, TypeScript, Tailwind CSS, Prisma, PostgreSQL, Zod, date-fns, Recharts, Vitest, Docker Compose, and a deterministic mock flight provider.

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Copy environment variables:

```bash
cp .env.example .env
```

3. Start PostgreSQL and Redis:

```bash
docker compose up -d
```

4. Generate Prisma client and apply the schema:

```bash
npm run prisma:generate
npm run prisma:migrate -- --name init
```

5. Seed demo data:

```bash
npm run prisma:seed
```

6. Run the app:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Environment Variables

- `DATABASE_URL`: PostgreSQL connection string.
- `REDIS_URL`: reserved for BullMQ/Redis scheduling in a later version.
- `CRON_SECRET`: required by the daily scan endpoint when set.
- `RESEND_API_KEY`: optional; without it alerts are logged in the UI and console.
- `EMAIL_FROM`: future Resend sender address.
- `AMADEUS_CLIENT_ID` and `AMADEUS_CLIENT_SECRET`: optional real-provider credentials.
- `FLIGHT_PROVIDER`: defaults to `mock`.

## Running Tests

```bash
npm test
```

Tests cover date-pair generation, price comparison, new-low detection, alert decisions, offer filtering, mock provider determinism, and create-watch validation.

## Manual And Scheduled Scans

- Use the `Check prices now` button on dashboard cards or watch detail pages.
- Advance the deterministic mock market with `Advance demo day`.
- Trigger all active watches locally:

```bash
curl -X POST http://localhost:3000/api/jobs/daily-price-check \
  -H "x-cron-secret: dev-cron-secret"
```

Or run:

```bash
npm run scan:daily
```

## Mock Provider Behavior

The mock provider produces stable offers for a route/date pair within a simulated day and changes prices across simulated days. It models route distance, cabin class, weekends, holidays, peak periods, short booking windows, stop count, baggage, airline variation, and occasional promotion dips so the demo can show price drops and new lows.

## Optional Real Provider

The app includes a provider interface and an Amadeus configuration hook. Add `AMADEUS_CLIENT_ID`, `AMADEUS_CLIENT_SECRET`, and `FLIGHT_PROVIDER=amadeus` when implementing the adapter. The client never receives provider credentials.

## Known Limitations

- Authentication is a seeded demo user, not production auth.
- Email sending is represented by alert records and console logs unless Resend is wired in.
- Redis/BullMQ is documented in the stack but not required for the MVP; the cron endpoint is the scheduler abstraction.
- Nearby airports and natural-language trip parsing are marked coming soon.
- The Amadeus adapter is scaffolded but the mock provider is the complete working provider.

## Future Improvements

- NextAuth credentials login.
- BullMQ recurring scans with duplicate-job locks.
- Real Amadeus offer adapter and provider rate-limit handling.
- AI parsing for flexible natural-language availability.
- Personalized offer ranking from user behavior.
