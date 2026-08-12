---
Task ID: 3
Agent: main
Task: Implement registration, login, email verification, password reset

Work Log:
- Created lib/supabase/admin.ts — service-role Supabase client (bypasses RLS)
- Created lib/brevo.ts — Brevo transactional email client with HTML templates for verification and password reset emails
- Created POST /api/register — validates email/password/company, creates user via admin.createUser (auto-confirmed), generates 15-min verification token, stores in verification_tokens table, sends verification email via Brevo
- Created GET /api/verify?token=xxx — checks token exists, not expired, correct user_id; marks user_metadata.is_verified=true; deletes token; generates Supabase magic link via admin.generateLink for auto-login; redirects through Supabase -> /auth/callback -> /dashboard
- Created POST /api/auth/reset-password — generates recovery link via Supabase admin, sends via Brevo (email-enumeration-safe)
- Created POST /api/auth/resend-verification — looks up user, generates new token, sends fresh verification email
- Created /register page — email, password (8+ chars, upper+lower+digit), confirm password, company name (optional), client-side validation, "Check your email" confirmation state
- Rewrote /login page — email/password form via signInWithPassword, checks is_verified after login (signs out if unverified + shows resend button), "Forgot password?" link, "Create one" link, handles error/verified/unverified query params via Suspense
- Created /reset-password page — email input, "Send Reset Link" button, "Check your email" confirmation
- Updated middleware — protects /dashboard requiring auth + is_verified, redirects unverified users to /login?unverified=true, redirects verified users away from /login, /register, /reset-password
- Updated dashboard layout — async server component, checks auth + is_verified, redirects to /login if not verified
- Added verification_tokens table SQL to scheme.sql
- Added BREVO_API_KEY to .env.local.example
- Lint clean, dev server 200 on all routes, browser verified all 3 auth pages

Stage Summary:
- Full auth flow: Register -> Brevo verification email -> Click link -> Auto-login -> Dashboard
- Login: Email/password with is_verified gate and resend verification option
- Password reset: Magic link via Supabase recovery, sent through Brevo
- Middleware + dashboard layout double-guard on is_verified
