# BidBuilder AI — Deployment Setup

## 1. Supabase Database

1. Go to Supabase Dashboard → SQL Editor
2. Copy the contents of `supabase/migrations/scheme.sql` and run it
3. This creates all tables, RLS policies, indexes, and triggers

## 2. Environment Variables (Vercel)

Go to Vercel → Project Settings → Environment Variables and add:

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API → `anon` `public` key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → `service_role` **secret** key |
| `BREVO_API_KEY` | Brevo Dashboard → API Keys |
| `BREVO_SENDER_EMAIL` | Your sender email (must be verified in Brevo) |
| `BREVO_SENDER_NAME` | e.g. `BidBuilder AI` |
| `OPENROUTER_API_KEY` | OpenRouter Dashboard → Keys |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary Dashboard |
| `CLOUDINARY_API_KEY` | Cloudinary Dashboard |
| `CLOUDINARY_API_SECRET` | Cloudinary Dashboard |

## 3. Supabase Auth Settings

In Supabase Dashboard → Authentication → URL Configuration:
- Site URL: your Vercel domain (e.g. `https://bidbuilder-ai.vercel.app`)
- Redirect URLs: add `https://bidbuilder-ai.vercel.app/auth/callback`

## 4. Deploy

```bash
npm install
npm run build
```

Or push to GitHub and connect to Vercel for automatic deploys.
