# Lume N Bloom storefront

The storefront now includes email/password account screens, customer order history, delivery details, server-calculated order totals, Razorpay Standard Checkout, server-side payment signature verification, and a signed Razorpay webhook endpoint.

## Local setup

1. Install Node.js 20.6 or newer.
2. Create a Supabase project. In its SQL Editor, run `supabase-schema.sql`.
3. In your Supabase project, enable email/password sign-in. Set the site URL and allowed redirect URL to your deployed HTTPS storefront URL (for local development, `http://localhost:4173`).
4. Copy `.env.example` to `.env` and fill in the project URL, Supabase publishable/anon key, Supabase service-role key, and Razorpay **test mode** key ID and secret. Keep `.env` private; never place the service-role key or Razorpay secret in browser code or commit them to a public repository.
5. Run `npm start`, then open `http://localhost:4173`.
6. In Razorpay test mode, point a webhook at `https://YOUR_DOMAIN/api/razorpay-webhook`, set the same random webhook secret in `.env`, and enable `payment.captured`, `payment.failed`, and `order.paid`.
7. Test signup/email confirmation and password sign-in, a test payment, a failed payment, and order history before using live keys.

## Before taking live orders

- Keep `index.html` and `server.js` product names and prices in sync when changing the catalog. The server values are authoritative for payments.
- The red teddy bear uses your requested tiers: ₹80 each for 1–9 pieces, ₹70 each for 10–25, and ₹65 each for 26+, with 5% GST included. The prices in your Flower Candle collection document have been added to the corresponding flower, bouquet, pillar, themed, coffee, mini and festive listings. Products without a price in that document remain price coming soon and cannot be checked out.
- Confirm your shipping charges, tax treatment, service area, return policy, and order confirmation process. The current total has no shipping or tax added.
- Deploy behind HTTPS, configure production Supabase redirect URLs and Razorpay webhooks, and verify a captured payment in Razorpay before fulfilling an order. Keep all private keys in your host's secret manager.
- Connect a newsletter provider before collecting newsletter signups. The current newsletter form is only a UI demonstration.

No payment credentials are included in this project. The checkout uses Razorpay's hosted checkout UI, so card information is entered with the payment provider rather than stored by this storefront.
