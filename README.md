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


## Newsletter subscriptions (Brevo)

The footer newsletter form now posts to `/api/newsletter`. The Worker adds the submitted email address to a Brevo contact list. The Brevo account and credentials are not included in this ZIP.

1. Create or sign in to a Brevo account: https://www.brevo.com/.
2. In Contacts, create a list named `Lume N Bloom Newsletter` and copy its numeric list ID.
3. Replace `YOUR_BREVO_LIST_ID` in `wrangler.email.toml` with that numeric ID.
4. Create a Brevo API key in SMTP & API > API Keys. Do not put the key in the website code or commit it to Git.
5. From this project folder, store the key as a Cloudflare Worker secret:
   `npx wrangler secret put BREVO_API_KEY --config wrangler.email.toml`
6. Paste the API key when prompted, then deploy:
   `npx wrangler deploy --config wrangler.email.toml`

The Worker uses Brevo's `POST /v3/contacts` endpoint with `updateEnabled: true`, so an existing contact can be added/updated in the chosen list. New subscribers should be collected only through the customer's deliberate form submission. Confirm your privacy notice and unsubscribe process before sending marketing campaigns.

## Final deployment checks

- Use Node.js 22.19.0 or newer with the current Wrangler version.
- Confirm `enquiries@lumenbloomcandles.com` is onboarded under Cloudflare Email Service > Email Sending. Email Routing alone does not authorize outbound sending.
- Confirm `lumenbloomcandles@gmail.com` is a verified destination address for the Cloudflare Free plan.
- Deploy the Worker and verify both routes in Workers & Pages > Settings > Domains & Routes.
- Test a contact enquiry and confirm the message arrives in Gmail. Test a newsletter signup and confirm the address appears in the selected Brevo list.
