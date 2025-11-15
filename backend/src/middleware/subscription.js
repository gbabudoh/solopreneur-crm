import { getDatabase } from '../db/init.js';
import { logger } from '../config/logger.js';

export function checkSubscription(req, res, next) {
  try {
    const userId = req.user.id;
    const db = getDatabase();

    const user = db.prepare(`
      SELECT 
        subscription_status,
        trial_ends_at,
        subscription_ends_at
      FROM users 
      WHERE id = ?
    `).get(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const now = new Date();
    const trialEndsAt = user.trial_ends_at ? new Date(user.trial_ends_at) : null;
    const subscriptionEndsAt = user.subscription_ends_at ? new Date(user.subscription_ends_at) : null;

    // Check if user has active subscription or trial
    const hasActiveTrial = user.subscription_status === 'trialing' && trialEndsAt && now <= trialEndsAt;
    const hasActiveSubscription = user.subscription_status === 'active' && subscriptionEndsAt && now <= subscriptionEndsAt;

    if (!hasActiveTrial && !hasActiveSubscription) {
      return res.status(402).json({ 
        error: 'Subscription required',
        message: 'Your trial has ended or subscription is inactive. Please subscribe to continue.',
        code: 'SUBSCRIPTION_REQUIRED'
      });
    }

    // Add subscription info to request
    req.subscription = {
      status: user.subscription_status,
      isTrial: hasActiveTrial,
      trialEndsAt: user.trial_ends_at,
      subscriptionEndsAt: user.subscription_ends_at
    };

    next();
  } catch (error) {
    logger.error('Subscription check error:', error);
    res.status(500).json({ error: 'Failed to check subscription' });
  }
}

// Optional: Soft check that doesn't block but adds warning
export function checkSubscriptionSoft(req, res, next) {
  try {
    const userId = req.user.id;
    const db = getDatabase();

    const user = db.prepare(`
      SELECT 
        subscription_status,
        trial_ends_at,
        subscription_ends_at
      FROM users 
      WHERE id = ?
    `).get(userId);

    if (user) {
      const now = new Date();
      const trialEndsAt = user.trial_ends_at ? new Date(user.trial_ends_at) : null;
      const subscriptionEndsAt = user.subscription_ends_at ? new Date(user.subscription_ends_at) : null;

      const hasActiveTrial = user.subscription_status === 'trialing' && trialEndsAt && now <= trialEndsAt;
      const hasActiveSubscription = user.subscription_status === 'active' && subscriptionEndsAt && now <= subscriptionEndsAt;

      req.subscription = {
        status: user.subscription_status,
        isTrial: hasActiveTrial,
        isActive: hasActiveTrial || hasActiveSubscription,
        trialEndsAt: user.trial_ends_at,
        subscriptionEndsAt: user.subscription_ends_at,
        needsPayment: !hasActiveTrial && !hasActiveSubscription
      };
    }

    next();
  } catch (error) {
    logger.error('Subscription soft check error:', error);
    next(); // Continue anyway
  }
}
