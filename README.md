# HumanLink Talent Solutions

Next.js website and recruitment CRM foundation.

## Local setup

1. Install dependencies: `npm install` (includes `@supabase/supabase-js` and `@supabase/ssr`).
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from your Supabase project's API settings.
4. Start the app: `npm run dev`.

The publishable key is designed for browser use; database access must be protected by Row Level Security. Never put a Supabase secret/service-role key in a `NEXT_PUBLIC_*` variable or commit `.env.local`.

## Current status

The public homepage and staff authentication/dashboard foundation are present. The CRM still needs the database migration, owner bootstrap, permission tests, candidate consent intake, secure resume upload, and operational forms before real candidate data can be used. The sample records on the public demo are not connected to Supabase.

Do not import or share candidate personal data unless the source terms and lawful basis have been reviewed and the candidate has given the required permission.
