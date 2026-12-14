# Stripe course payments

Course prices are charged in USD through Stripe Checkout. Stripe hosts the payment
form, so card details are never handled or stored by this application. Checkout
offers the payment methods enabled for your Stripe account and eligible for the
customer's location.

## Configure test payments

1. Create or sign in to your Stripe account and open **Developers → API keys**.
2. Copy the **test-mode secret key** into the root `.env` file:

   ```env
   STRIPE_SECRET_KEY=sk_test_...
   FRONTEND_URL=http://localhost:5173
   ```

3. In another terminal, forward Stripe test webhooks to the backend:

   ```text
   stripe listen --forward-to localhost:3000/api/payments/webhook
   ```

   Copy the `whsec_...` signing secret printed by Stripe CLI into the root `.env`:

   ```env
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```

4. Restart the backend. Do not put secret keys in frontend environment variables,
   source files, screenshots, or chat messages.
5. In Stripe Dashboard, enable the payment methods you want to offer. Stripe
   Checkout will show methods supported by the account, currency, and buyer.

## Prepare a course for sale

Preview catalog prices and durations are sample estimates and cannot be purchased.
Sign in as the Owner and open **Dashboard → Manage courses**. Create or import a
draft, set its real price and duration, confirm that pricing is accurate, add at
least one lesson, and publish it. Add an optional video URL to any lesson:
YouTube and Vimeo videos play inline, direct MP4/WebM/OGG links use the built-in
player, and other supported links open separately. For the course thumbnail,
paste a direct image URL or YouTube video link, or upload a local JPG, PNG, WebP,
or GIF image up to 6 MB. Manual payment instructions are optional when using Stripe.

After a successful Stripe payment, the webhook records the payment and approves
the learner's enrollment. The success page also verifies the Checkout Session
directly with Stripe, so it can confirm access if the webhook is delayed.

## Manage website services

Only the Owner can open **Dashboard → Manage services**. Import the current
website services to manage the existing listings, or create a new service. Edit
the listing fields, choose its display order, publish or unpublish it, and delete
services that are no longer offered. Only published services appear publicly.

## Go live

Before accepting real payments, configure an HTTPS webhook endpoint in Stripe
Dashboard at `https://YOUR_SITE/api/payments/webhook` for these events:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`

Set `STRIPE_WEBHOOK_SECRET` to that endpoint's signing secret, replace the test
secret key with the live-mode secret key, and set `FRONTEND_URL` to the public
website origin. Test the complete purchase and enrollment flow in test mode first.
