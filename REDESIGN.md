# JS Ventures on Vercel

Import the repository root with the small-business-redesign branch for preview. The generated HTML is checked in. Run python3 build.py after editing templates. The Vercel build uses Node, with no Python runtime or third-party packages required. npm run build outputs the static pages to dist. The api/order.js function runs separately. npm test uses mocks and makes no provider calls.

## Orders

Connect a persistent Upstash Redis database via Vercel Marketplace. Use separate databases for preview and production with eviction disabled. The function and operator CLI read KV_REST_API_URL and KV_REST_API_TOKEN or UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. Keep write tokens server-side only. Redeploy after configuration. Until then, WhatsApp and email requests work independently and the portal displays a fallback.

Checkout prepares a request. The customer chooses where to send it. After agreeing scope and price, run these commands on a trusted operator machine with matching environment variables. Record the operator reference separately. Share the private customer code securely with the customer. Anyone with the code can view and approve that order. For lost codes, revoke the old record before reissuing access. Use only protected HTTPS delivery links. Keep personal data out of service titles.

```
node scripts/orders.mjs new "Website development" 34
node scripts/orders.mjs show REFERENCE
node scripts/orders.mjs paid REFERENCE deposit
node scripts/orders.mjs draft REFERENCE https://example.org/protected-draft
# Customer approves or requests changes at portal.html. Repeat draft after revisions.
node scripts/orders.mjs paid REFERENCE balance
node scripts/orders.mjs deliver REFERENCE https://example.org/protected-final
```

Use whole AED totals. Production payments are manual. Arrange Ziina payment links separately and verify each payment before recording it. No automatic charge, webhook or subscription. Review pricing, policies, provider terms, access controls, backups, data retention and rate limits before launch.

## Optional preview test payments

Set JSV_SANDBOX=1 on the preview and local operator CLI, ZIINA_API_KEY on the preview server, and JSV_SITE_URL to the HTTPS preview origin. Never enable sandbox settings in production. Create a fresh test order. In place of each paid command, use the private code in the portal and select the test payment button. After completing the hosted test, re-enter the code. The server verifies the payment intent ID, status, AED currency and expected amount on lookup. Test payment creation always uses test=true and is disabled on Vercel production. No live integration has been verified.

Support is available in four languages. Website copy is English.
