# Checkout.com Webhook Configuration Guide

Webhooks allow Checkout.com to notify your backend asynchronously when the status of a payment changes (e.g., when a payment is approved, captured, declined, or refunded). This guide explains how to set up, test, and verify webhooks locally and in production.

---

## Step 1: Set up a Local Tunnel (For Local Development)

Because Checkout.com cannot send requests directly to `localhost`, you must use a tunneling service like **ngrok** to expose your local server (`http://localhost:3000`) to the internet.

1. **Install ngrok** (if not already installed):
   ```bash
   brew install ngrok/ngrok/ngrok
   ```
   *(Or download it from [ngrok.com](https://ngrok.com/))*

2. **Start the tunnel** pointing to your Express server's port:
   ```bash
   ngrok http 3000
   ```

3. **Copy the Public Forwarding URL**:
   Look for the `Forwarding` row in the ngrok output. For your current session, this is:
   `https://venose-easefully-reinaldo.ngrok-free.dev`

4. **Construct your Webhook Endpoint URL**:
   Append your payment route path (`/api/payments/webhook`) to the forwarding URL:
   `https://venose-easefully-reinaldo.ngrok-free.dev/api/payments/webhook`

---

## Step 2: Configure Webhook in Checkout.com Hub (Dashboard)

1. Log in to your [Checkout.com Dashboard](https://sandbox.checkout.com) (Sandbox environment).
2. Navigate to **Developers** > **Webhooks** from the sidebar menu.
3. Click the **New Webhook** (or **Create Webhook**) button.
4. Fill in the webhook details:
   - **Name**: e.g., `Development Backend` or `Production Backend`
   - **URL**: Paste your forwarding URL (e.g., `https://venose-easefully-reinaldo.ngrok-free.dev/api/payments/webhook`).
     *(Note: Ensure you include the `/api` prefix, so it is `/api/payments/webhook` and not just `/payments/webhook`)*
   - **Event Type / Subscriptions**: Select the events you want to listen to. We recommend subscribing to at least:
     - `payment_approved`
     - `payment_captured`
     - `payment_declined`
     - `payment_canceled`
     - `payment_refunded`
   - **Signature Key Algorithm**: Select **HMAC-SHA256** (Default).
5. Click **Create Webhook** to save.

---

## Step 3: Configure Environment Variables

1. Once the webhook is created, Checkout.com will display a **Webhook Signature Key** and an **Authorization Header Key**. Copy both keys.
2. Open your backend environment configuration file `backend/.env`.
3. Set the variables:
   ```env
   CHECKOUT_WEBHOOK_SIGNATURE_KEY=fc2c2c90-65f5-4aa5-9cd7-71062583700d
   CHECKOUT_WEBHOOK_AUTH_KEY=f2c7bd74-8d3b-43cf-9b83-40be369b0b9a
   ```
4. Restart your Node.js backend to apply the changes (if not using nodemon):
   ```bash
   npm run dev
   ```

---

## Step 4: Verification and Testing

Our Express backend automatically parses the raw request body and verifies the signature using the `cko-signature` header sent by Checkout.com.

### How the Verification Works (`backend/src/middleware/webhookValidator.js`)
1. Checkout.com signs the raw payload body with your Webhook Signature Key using HMAC-SHA256 and sends the signature in the `cko-signature` header.
2. The server reconstructs the signature using the raw payload body and the `CHECKOUT_WEBHOOK_SIGNATURE_KEY`.
3. If they match (compared securely using `crypto.timingSafeEqual`), the webhook is processed; otherwise, it returns `401 Unauthorized`.

### Testing Webhooks
1. **Triggering from the Dashboard**:
   - Go to your webhook in the Checkout.com Hub.
   - Click the **Test Webhook** or **Send Test Event** option.
   - Choose an event type (e.g., `payment_approved`) and click **Send**.
2. **Observing Logs**:
   - Check your terminal console where your Express backend is running.
   - You should see logs like:
     ```text
     [2026-05-23T21:45:00.000Z] POST /api/payments/webhook
     Webhook signature validated successfully.
     PaymentController - Webhook Event Received: payment_approved Event ID: evt_abc123
     Payment approved for reference ORD-998877, payment ID: pay_xyz987
     ```

---

## Step 5: Webhook Event Payloads (Reference)

Here is a simplified example of the payload payload received by the webhook for `payment_approved`:

```json
{
  "id": "evt_uoqf6dxbix2u7jmxw6ycr6mhy4",
  "type": "payment_approved",
  "created_on": "2026-05-23T16:15:30Z",
  "data": {
    "id": "pay_5hx3n2tqomwe3oyz42d4s42z5e",
    "action_id": "act_5hx3n2tqomwe3oyz42d4s42z5e",
    "amount": 2999,
    "currency": "USD",
    "approved": true,
    "status": "Authorized",
    "reference": "ORD-12345",
    "customer": {
      "id": "cus_w4f24b22j3jupjznm2cghc2tye",
      "email": "customer@example.com"
    },
    "source": {
      "type": "card",
      "expiry_month": 12,
      "expiry_year": 2028,
      "last4": "4242",
      "fingerprint": "8d8b9d885a06bc7569b9173bbff4b8bb6a6dfbf8a59be5b69aa3dfd46b74e8b3",
      "bin": "424242",
      "card_type": "Visa",
      "card_category": "Consumer",
      "issuer": "JPMORGAN CHASE BANK NA",
      "issuer_country": "US",
      "product_id": "A",
      "product_type": "Visa Traditional"
    }
  },
  "_links": {
    "self": {
      "href": "https://api.sandbox.checkout.com/events/evt_uoqf6dxbix2u7jmxw6ycr6mhy4"
    }
  }
}
```
