import express from 'express';
import { getStripeClient, STRIPE_WEBHOOK_SECRET } from '../config/stripe.js';
import { getDatabase } from '../db/init.js';
import { logger } from '../config/logger.js';

const router = express.Router();

// Stripe webhook endpoint (must be raw body)
router.post('/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const stripe = getStripeClient();

  if (!stripe || !STRIPE_WEBHOOK_SECRET) {
    logger.error('Stripe webhook: Stripe not configured');
    return res.status(500).send('Stripe not configured');
  }

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    logger.error(`Stripe webhook signature verification failed: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  const db = getDatabase();

  // Handle the event
  try {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = event.data.object;
        const userId = subscription.metadata.userId;

        if (userId) {
          const trialEnd = subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null;
          const currentPeriodEnd = new Date(subscription.current_period_end * 1000).toISOString();

          db.prepare(`
            UPDATE users 
            SET 
              stripe_subscription_id = ?,
              subscription_status = ?,
              trial_ends_at = ?,
              subscription_ends_at = ?,
              updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(
            subscription.id,
            subscription.status,
            trialEnd,
            currentPeriodEnd,
            userId
          );

          logger.info(`Subscription ${event.type} for user ${userId}: ${subscription.status}`);
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        const userId = subscription.metadata.userId;

        if (userId) {
          db.prepare(`
            UPDATE users 
            SET 
              subscription_status = 'canceled',
              updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(userId);

          logger.info(`Subscription canceled for user ${userId}`);
        }
        break;
      }

      case 'customer.subscription.trial_will_end': {
        const subscription = event.data.object;
        const userId = subscription.metadata.userId;
        
        // TODO: Send email notification that trial is ending
        logger.info(`Trial ending soon for user ${userId}`);
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object;
        const subscription = invoice.subscription;
        
        if (subscription) {
          const sub = await stripe.subscriptions.retrieve(subscription);
          const userId = sub.metadata.userId;

          if (userId) {
            db.prepare(`
              UPDATE users 
              SET subscription_status = 'active'
              WHERE id = ?
            `).run(userId);

            logger.info(`Payment succeeded for user ${userId}`);
          }
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        const subscription = invoice.subscription;
        
        if (subscription) {
          const sub = await stripe.subscriptions.retrieve(subscription);
          const userId = sub.metadata.userId;

          if (userId) {
            db.prepare(`
              UPDATE users 
              SET subscription_status = 'past_due'
              WHERE id = ?
            `).run(userId);

            logger.warn(`Payment failed for user ${userId}`);
            // TODO: Send email notification
          }
        }
        break;
      }

      default:
        logger.info(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    logger.error('Webhook handler error:', error);
    res.status(500).json({ error: 'Webhook handler failed' });
  }
});

export default router;
