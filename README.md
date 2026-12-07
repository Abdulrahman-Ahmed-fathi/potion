This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Database Configuration (Prisma + Supabase PostgreSQL)

This application uses Prisma with Supabase PostgreSQL. Two connection strings are configured:

1. **`DATABASE_URL` (Runtime / Application Queries)**:
   Must point to the Supabase **Transaction Pooler** (port `6543`) with explicit parameters:
   - `pgbouncer=true`: Required when connecting through PgBouncer in transaction mode.
   - `connection_limit=1` on serverless (or `connection_limit=5` on a long-running server).
   - `connect_timeout=15` and `pool_timeout=20` (recommended).

   Example (serverless):
   ```
   DATABASE_URL="postgresql://postgres.<project-ref>:<password>@aws-0-eu-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1&connect_timeout=15&pool_timeout=20"
   ```

2. **`DIRECT_URL` (Migrations Only)**:
   Must point to the Supabase **Direct** or **Session Pooler** connection (port `5432`), used by Prisma Migrate:
   ```
   DIRECT_URL="postgresql://postgres.<project-ref>:<password>@aws-0-eu-west-1.pooler.supabase.com:5432/postgres"
   ```

3. **Row-Level Security (RLS) & Supabase Data API**:
   Every table in `public` has Row-Level Security enabled with no public policies, so PostgREST (`anon` / `authenticated`) cannot read or write any table. Prisma connects with the privileged `postgres` role and continues to work normally.
   - Verify RLS status anytime with: `node scripts/check-rls.mjs`
   - **Recommended**: In the Supabase Dashboard under **Project Settings -> Data API**, turn **Enable Data API** off if you do not use the Supabase REST/GraphQL Data API directly from the browser.

4. **Read Query Retries**:
   Transient database errors (`P1001`, `P1002`, `P1008`, `P1017` / ConnectionReset 10054, `P2024` pool timeout) on read queries are automatically retried up to 2 times with exponential backoff using `withDbRetry` in `lib/db-retry.ts`. Writes are never retried automatically. Exhausted retries return HTTP 503.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
