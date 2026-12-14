# Release A — Gold frontend only

Founder requested direct promotion of frontend to main for visual evaluation, 2026-12-14.
Base Gold 4696701c302087d925cd9cf54c2465cb09a8d271; previous main c55bec38acff2ed5418316ad0629c215cd4144b1. No backend, checkout, Stripe, database or Vercel configuration changes in this commit.
Pending Gold views (Observer module, routing preview, commercial merchant/admin and new payment links) show an unavailable notice, not live actions. Existing transactions and balances remain in their legacy sections. Re-enable only after compatible backend/checkout release and end-to-end tests. This is a frontend release candidate, not financial acceptance. Browser/auth and real API compatibility still require verification. Rollback via previous Vercel production deployment or a normal revert; no force push.
