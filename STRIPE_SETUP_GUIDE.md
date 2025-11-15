# Stripe Subscription Setup Guide

## Overview
Your CRM now has subscription billing with:
- **$19/month** Professional Plan
- **14-day free trial** (no credit card required)
- Automatic billing via Stripe
- Customer portal for managing subscriptions

## Step 1: Create Stripe Account

1. Go to https://stripe.com
2. Click "Sign up" (or "Sign in" if you have an account)
3. Complete registration
4. Verify your email

## Step 2: Get API Keys

### Test Mode (for development):
1. Go to https://dashboard.stripe.com/test/apikeys
2. Copy your keys:
   - **Publishable key**: `pk_test_...`
   - **Secret key**: `sk_test_...` (click "Reveal test key")

### Live Mode (for production):
1. Complete Stripe account verification
2. Go to https://dashboard.stripe.com/apikeys
3. Copy your live keys:
   - **Publishable key**: `pk_live_...`
   - **Secret key**: `sk_live_...`

## Step 3: Create Product and Price

### In Stripe Dashboard:

1. **Go to Products**
   - Click "Products" in left sidebar
   - Click "+ Add product"

2. **Create Product:**
   ```
   Name: Solopreneur CRM - Professional
   Description: Full-featured CRM for solopreneurs
   ```

3. **Add Pricing:**
   ```
   Pricing model: Standard pricing
   Price: $19.00
   Billing period: Monthly
   Currency: USD (or your preferred currency)
   ```

4. **Enable Trial:**
   - Under "Additional options"
   - Check "Offer a free trial"
   - Trial period: 14 days

5. **Save Product**
   - Click "Save product"
   - Copy the **Price ID** (starts with `price_...`)

## Step 4: Configure Webhook

### Create Webhook Endpoint:

1. **Go to Webhooks**
   - Click "Developers" in left sidebar
   - Click "Webhooks"
   - Click "+ Add endpoint"

2. **Endpoint Configuration:**
   ```
   Endpoint URL: https://yourdomain.com/api/webhooks/stripe
   (For local testing: Use ngrok or Stripe CLI)
   
   Description: CRM Subscription Events
   ```

3. **Select Events to Listen To:**
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `customer.subscription.trial_will_end`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`

4. **Save Endpoint**
   - Click "Add endpoint"
   - Copy the **Signing secret** (starts with `whsec_...`)

## Step 5: Update Environment Variables

Add to your `backend/.env` file:

```env
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_your_actual_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_actual_publishable_key
STRIPE_PRICE_ID=price_your_actual_price_id
STRIPE_WEBHOOK_SECRET=whsec_your_actual_webhook_secret

# URLs
APP_URL=http://localhost:4000
FRONTEND_URL=http://localhost:5173
```

## Step 6: Test Locally with Stripe CLI (Optional)

### Install Stripe CLI:
```bash
# Windows (with Scoop)
scoop install stripe

# Mac (with Homebrew)
brew install stripe/stripe-cli/stripe

# Or download from: https://stripe.com/docs/stripe-cli
```

### Login and Forward Webhooks:
```bash
stripe login
stripe listen --forward-to localhost:4000/api/webhooks/stripe
```

This will give you a webhook secret starting with `whsec_...`

## Step 7: Test the Integration

### 1. Register a New User
- User automatically gets 14-day trial
- No payment required

### 2. Check Subscription Status
```bash
GET /api/subscription/status
```

Response:
```json
{
  "status": "trialing",
  "plan": "professional",
  "isActive": true,
  "isTrial": true,
  "trialEndsAt": "2024-01-15T10:00:00.000Z",
  "trialDaysLeft": 14,
  "needsPayment": false
}
```

### 3. Test Checkout
- Click "Upgrade" or "Subscribe" button
- Use Stripe test card: `4242 4242 4242 4242`
- Any future expiry date
- Any CVC

### 4. Test Webhook Events
- Complete a test payment
- Check server logs for webhook events
- Verify subscription status updates

## Stripe Test Cards

### Successful Payment:
```
Card: 4242 4242 4242 4242
Expiry: Any future date
CVC: Any 3 digits
ZIP: Any 5 digits
```

### Payment Requires Authentication (3D Secure):
```
Card: 4000 0025 0000 3155
```

### Payment Declined:
```
Card: 4000 0000 0000 9995
```

More test cards: https://stripe.com/docs/testing

## Subscription Flow

### New User Registration:
1. User signs up
2. Gets 14-day free trial automatically
3. Can use all features
4. No credit card required

### Trial Period:
- Days 1-13: Full access, no payment
- Day 14: Trial ending notification (optional)
- Day 15: Trial expires, payment required

### Subscription:
1. User clicks "Subscribe" button
2. Redirected to Stripe Checkout
3. Enters payment details
4. Subscription created with 14-day trial
5. After trial: First payment charged
6. Monthly billing continues

### Managing Subscription:
- User clicks "Manage Subscription"
- Redirected to Stripe Customer Portal
- Can update payment method
- Can cancel subscription
- Can view invoices

## Webhook Events Handled

### `customer.subscription.created`
- New subscription created
- Updates user's subscription status
- Sets trial end date

### `customer.subscription.updated`
- Subscription status changed
- Updates user's subscription info
- Handles plan changes

### `customer.subscription.deleted`
- Subscription canceled
- Sets status to 'canceled'
- User loses access after period ends

### `invoice.payment_succeeded`
- Payment successful
- Sets status to 'active'
- Extends subscription period

### `invoice.payment_failed`
- Payment failed
- Sets status to 'past_due'
- Send notification to user

### `customer.subscription.trial_will_end`
- Trial ending in 3 days
- Send reminder email (optional)

## Security Best Practices

### 1. Never Expose Secret Keys
- Keep `STRIPE_SECRET_KEY` in `.env` only
- Never commit to version control
- Use different keys for test/live

### 2. Verify Webhook Signatures
- Always verify webhook signatures
- Prevents fake webhook attacks
- Already implemented in code

### 3. Use HTTPS in Production
- Stripe requires HTTPS for webhooks
- Use SSL certificate
- Redirect HTTP to HTTPS

### 4. Validate on Server
- Never trust client-side data
- Always verify with Stripe API
- Check subscription status server-side

## Production Checklist

Before going live:

- [ ] Complete Stripe account verification
- [ ] Switch to live API keys
- [ ] Update webhook endpoint to production URL
- [ ] Test live payment flow
- [ ] Set up proper error monitoring
- [ ] Configure email notifications
- [ ] Add terms of service
- [ ] Add privacy policy
- [ ] Test cancellation flow
- [ ] Set up invoice emails in Stripe

## Pricing Strategy

### Current Plan:
```
Professional Plan
- $19/month
- 14-day free trial
- Unlimited clients
- Unlimited deals & proposals
- All features included
```

### Future Plans (Optional):
```
Starter: $9/month
- Up to 50 clients
- Basic features

Professional: $19/month (Current)
- Unlimited clients
- All features

Business: $39/month
- Multi-user access
- Priority support
- API access
```

## Monitoring & Analytics

### Stripe Dashboard:
- View all subscriptions
- Track MRR (Monthly Recurring Revenue)
- See churn rate
- Monitor failed payments
- View customer lifetime value

### Key Metrics to Track:
- Trial conversion rate
- Churn rate
- MRR growth
- Customer acquisition cost
- Lifetime value

## Troubleshooting

### Webhook Not Receiving Events:
1. Check webhook URL is correct
2. Verify endpoint is publicly accessible
3. Check webhook secret is correct
4. Look at webhook logs in Stripe Dashboard

### Payment Failing:
1. Check Stripe API keys are correct
2. Verify price ID is correct
3. Check customer has valid payment method
4. Review Stripe logs for errors

### Subscription Not Updating:
1. Check webhook is configured
2. Verify webhook secret
3. Check server logs for errors
4. Manually trigger webhook in Stripe Dashboard

## Support Resources

- **Stripe Documentation**: https://stripe.com/docs
- **Stripe API Reference**: https://stripe.com/docs/api
- **Stripe Testing**: https://stripe.com/docs/testing
- **Stripe Support**: https://support.stripe.com

## Next Steps

1. Complete Stripe setup (Steps 1-5)
2. Test with test cards
3. Implement frontend UI (coming next)
4. Test full flow
5. Go live!

---

**Your subscription system is ready!** 💳
