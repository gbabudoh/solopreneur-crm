import Stripe from 'stripe';
import { logger } from './logger.js';

let stripe = null;

export function getStripeClient() {
  if (!stripe && process.env.STRIPE_SECRET_KEY) {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2023-10-16',
    });
    logger.info('Stripe client initialized');
  }
  return stripe;
}

// Subscription plan configuration
export const SUBSCRIPTION_PLANS = {
  PROFESSIONAL: {
    name: 'Professional',
    price: 19.00,
    priceId: process.env.STRIPE_PRICE_ID, // Set in Stripe Dashboard
    interval: 'month',
    trialDays: 14,
    features: [
      'Unlimited clients',
      'Unlimited deals & proposals',
      'Email proposal sending',
      'Proposal tracking',
      'Task management',
      'Notes & activities',
      'Analytics & reporting',
      'Email support'
    ]
  }
};

export const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
