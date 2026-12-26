# Lume N Bloom storefront

The storefront includes email/password account screens, customer order history, product browsing, and a WhatsApp order enquiry. Online checkout is temporarily disabled while the business completes payment-provider onboarding. Customers can review their bag and send its contents to Lume N Bloom on WhatsApp to confirm availability, delivery, and payment arrangements.

## Local setup

1. Install Node.js 20.6 or newer.
2. Create a Supabase project. In its SQL Editor, run `supabase-schema.sql`.
3. In your Supabase project, enable email/password sign-in. Set the site URL and allowed redirect URL to your deployed HTTPS storefront URL (for local development, `http://localhost:4173`).
4. Copy `.env.example` to `.env` and fill in the Supabase project URL, publishable/anon key, and service-role key. Keep `.env` private and never place the service-role key in browser code or commit it to a public repository.
5. Run `npm start`, then open `http://localhost:4173`.
6. Test signup/email confirmation, password sign-in, and order history.

## Before taking live orders

- Keep `index.html` and `server.js` product names and prices in sync when changing the catalog.
- The red teddy bear uses your requested tiers: ₹80 each for 1–9 pieces, ₹70 each for 10–25, and ₹65 each for 26+, with 5% GST included. The prices in your Flower Candle collection document have been added to the corresponding flower, bouquet, pillar, themed, coffee, mini and festive listings. Products without a price in that document remain price coming soon and cannot be checked out.
- Confirm your shipping charges, tax treatment, service area, return policy, and order confirmation process. The current total has no shipping or tax added.
- Online payment endpoints currently return a disabled response. Re-enable them only after merchant onboarding and payment configuration are complete. Keep all private keys in your host's secret manager.
- Connect a newsletter provider before collecting newsletter signups. The current newsletter form is only a UI demonstration.

## Cloudflare email enquiries

The Contact section now has a structured enquiry form for the customer's name, email, optional mobile number, optional product or collection, and message. It posts to `/api/enquiry`; the Cloudflare Worker sends the details to `lumenbloomcandles@gmail.com` and sets the customer's email as the reply-to address.

1. In Cloudflare Email Service, onboard a domain you own for Email Sending and wait for its DNS setup to complete. Cloudflare requires the sender to use that verified domain; do not use the Gmail inbox as the sender.
2. Edit `wrangler.email.toml` and the configured sender is `enquiries@lumenbloomcandles.com`. This sender domain must be onboarded and verified under Cloudflare Email Sending (Email Routing alone is not sufficient). The recipient is already fixed to your Gmail inbox in both the Worker and the binding restriction.
3. From this folder, deploy the email Worker with `npx wrangler deploy --config wrangler.email.toml`.
4. In Cloudflare, the Wrangler configuration includes routes for `lumenbloomcandles.com/api/enquiry*` and `www.lumenbloomcandles.com/api/enquiry*`. Both hostnames must be proxied through the same Cloudflare zone and point to this Worker. Keep the storefront form and Worker on the same hostname so the form can use its same-origin `/api/enquiry` request.
5. On the Workers Free plan, add and verify `lumenbloomcandles@gmail.com` as a destination address in Cloudflare Email Service. Cloudflare documents that Free plan sends are limited to verified destination addresses.

The form is ready in the site files, but email delivery starts only after the sender domain, destination verification and Worker route are configured in your Cloudflare account. Email Service requires Cloudflare DNS for the sending domain.

The cart's WhatsApp button opens a prefilled order enquiry to 9347471761. The customer reviews and sends it in WhatsApp; payment and delivery arrangements are confirmed directly with Lume N Bloom. Razorpay checkout is currently disabled.
