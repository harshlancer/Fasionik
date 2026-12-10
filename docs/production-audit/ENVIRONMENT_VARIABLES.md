# FASIONIK® V1.0 — Environment Variables Reference

> **Security Note:** Never commit actual secrets or `.env` files to Git. Configure all production values in **Netlify → Site configuration → Environment variables**.

| Variable | Scope | Required | Description |
|---|---|---|---|
| `SESSION_SECRET` | Server only | **Yes** | Random 32+ byte secret used to sign and verify HMAC-SHA256 `fasionik_session` cookies (`lib/auth.ts`). |
| `ADMIN_EMAIL` | Server only | **Yes** | Primary admin login email (`lib/storage.ts`). |
| `ADMIN_PASSWORD` | Server only | **Yes** | Primary admin password (should be replaced by Supabase Auth or a bcrypt/scrypt hash in production). |
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | **Yes** | Base Supabase project URL (e.g., `https://<project-ref>.supabase.co`, without `/rest/v1/`). |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | **Yes** | Supabase secret/service-role key used exclusively in server-side API routes and SSR pages (`lib/supabase.ts`). Never expose to the browser. |
| `RAZORPAY_KEY_ID` | Server (returned to Checkout.js) | For live payments | Razorpay Key ID (`rzp_test_...` or `rzp_live_...`) used to create orders and initialize Razorpay Checkout. |
| `RAZORPAY_KEY_SECRET` | Server only | For live payments | Razorpay Key Secret used to authenticate `/v1/orders` calls and verify HMAC-SHA256 payment signatures (`lib/razorpay.ts`). |
| `RAZORPAY_WEBHOOK_SECRET` | Server only | For live payments | Secret configured in Razorpay Dashboard for `https://fasionik-store.netlify.app/api/payments/webhook` (`x-razorpay-signature`). |
| `RESEND_API_KEY` | Server only | Optional (Phase 7) | API key for transactional order confirmation and shipping update emails. |
