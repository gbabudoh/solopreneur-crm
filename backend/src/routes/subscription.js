import express from 'express';
import { getStripeClient, SUBSCRIPTION_PLANS } from '../config/stripe.js';
import { getDatabase } from '../db/init.js';
import { logger } from '../config/logger.js';

const router = express.Router();

// Get current subscription status
router.get('/status', (req, res) => {
  try {
    const userId = req.user.id;
    const db = getDatabase();

    const user = db.prepare(`
      SELECT 
        subscription_status,
        subscription_plan,
        trial_ends_at,
        subscription_ends_at,
        stripe_customer_id,
        stripe_subscription_id
      FROM users 
      WHERE id = ?
    `).get(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if trial has expired
    const now = new Date();
    const trialEndsAt = user.trial_ends_at ? new Date(user.trial_ends_at) : null;
    const isTrialExpired = trialEndsAt && now > trialEndsAt;

    // Check if subscription has expired
    const subscriptionEndsAt = user.subscription_ends_at ? new Date(user.subscription_ends_at) : null;
    const isSubscriptionExpired = subscriptionEndsAt && now > subscriptionEndsAt;

    const status = {
      status: user.subscription_status,
      plan: user.subscription_plan,
      isActive: user.subscription_status === 'active' || 
                (user.subscription_status === 'trialing' && !isTrialExpired),
      isTrial: user.subscription_status === 'trialing',
      trialEndsAt: user.trial_ends_at,
      trialDaysLeft: trialEndsAt ? Math.max(0, Math.ceil((trialEndsAt - now) / (1000 * 60 * 60 * 24))) : 0,
      subscriptionEndsAt: user.subscription_ends_at,
      hasStripeCustomer: !!user.stripe_customer_id,
      hasStripeSubscription: !!user.stripe_subscription_id,
      needsPayment: isTrialExpired || isSubscriptionExpired || user.subscription_status === 'past_due'
    };

    res.json(status);
  } catch (error) {
    logger.error('Get subscription status error:', error);
    res.status(500).json({ error: 'Failed to get subscription status' });
  }
});

// Create checkout session for new subscription
router.post('/create-checkout', async (req, res) => {
  try {
    const userId = req.user.id;
    const db = getDatabase();
    const stripe = getStripeClient();

    if (!stripe) {
      return res.status(500).json({ error: 'Stripe not configured' });
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Create or get Stripe customer
    let customerId = user.stripe_customer_id;
    
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name,
        metadata: {
          userId: user.id.toString()
        }
      });
      
      customerId = customer.id;
      
      // Save customer ID
      db.prepare('UPDATE users SET stripe_customer_id = ? WHERE id = ?')
        .run(customerId, userId);
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: SUBSCRIPTION_PLANS.PROFESSIONAL.priceId,
          quantity: 1,
        },
      ],
      subscription_data: {
        trial_period_days: SUBSCRIPTION_PLANS.PROFESSIONAL.trialDays,
        metadata: {
          userId: user.id.toString()
        }
      },
      success_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/subscription/cancelled`,
      metadata: {
        userId: user.id.toString()
      }
    });

    logger.info(`Checkout session created for user ${userId}: ${session.id}`);

    res.json({ 
      sessionId: session.id,
      url: session.url 
    });
  } catch (error) {
    logger.error('Create checkout session error:', error);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

// Create portal session for managing subscription
router.post('/create-portal', async (req, res) => {
  try {
    const userId = req.user.id;
    const db = getDatabase();
    const stripe = getStripeClient();

    if (!stripe) {
      return res.status(500).json({ error: 'Stripe not configured' });
    }

    const user = db.prepare('SELECT stripe_customer_id FROM users WHERE id = ?').get(userId);
    
    if (!user || !user.stripe_customer_id) {
      return res.status(400).json({ error: 'No subscription found' });
    }

    // Create portal session
    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripe_customer_id,
      return_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/settings`,
    });

    res.json({ url: session.url });
  } catch (error) {
    logger.error('Create portal session error:', error);
    res.status(500).json({ error: 'Failed to create portal session' });
  }
});

// Get subscription plans
router.get('/plans', (req, res) => {
  res.json({
    plans: [SUBSCRIPTION_PLANS.PROFESSIONAL]
  });
});

export default router;
