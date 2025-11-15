import { useQuery, useMutation } from '@tanstack/react-query';
import { 
  CreditCard, 
  Calendar, 
  CheckCircle, 
  AlertCircle,
  ExternalLink,
  Loader
} from 'lucide-react';
import { apiClient } from '../lib/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { useAuthStore } from '../store/auth';

export function SettingsPage() {
  const { token } = useAuthStore();

  const { data: subscription, isLoading } = useQuery({
    queryKey: ['subscription'],
    queryFn: async () => {
      const response = await fetch('http://localhost:4000/api/subscription/status', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Failed to fetch subscription' }));
        throw new Error(error.error || 'Failed to fetch subscription');
      }
      return response.json();
    },
    enabled: !!token,
  });

  const createCheckoutMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('http://localhost:4000/api/subscription/create-checkout', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Failed to create checkout' }));
        throw new Error(error.error || 'Failed to create checkout');
      }
      return response.json();
    },
    onSuccess: (data) => {
      // Redirect to Stripe Checkout
      window.location.href = data.url;
    },
    onError: () => {
      toast.error('Failed to start checkout');
    }
  });

  const createPortalMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('http://localhost:4000/api/subscription/create-portal', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Failed to create portal' }));
        throw new Error(error.error || 'Failed to create portal');
      }
      return response.json();
    },
    onSuccess: (data) => {
      // Redirect to Stripe Customer Portal
      window.location.href = data.url;
    },
    onError: () => {
      toast.error('Failed to open billing portal');
    }
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-secondary-200 dark:bg-secondary-700 rounded w-1/4"></div>
          <div className="h-64 bg-secondary-200 dark:bg-secondary-700 rounded"></div>
        </div>
      </div>
    );
  }

  // Debug: Show if token is missing
  if (!token) {
    return (
      <div className="p-6">
        <div className="card">
          <div className="card-content">
            <h2 className="text-xl font-bold text-foreground mb-4">Authentication Required</h2>
            <p className="text-secondary-600 dark:text-secondary-400">
              Please log out and log back in to view your subscription.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Debug: Show if subscription data is not loaded
  if (!subscription && !isLoading) {
    return (
      <div className="p-6">
        <div className="card">
          <div className="card-content">
            <h2 className="text-xl font-bold text-foreground mb-4">Loading Subscription...</h2>
            <p className="text-secondary-600 dark:text-secondary-400">
              Unable to load subscription data. Please try refreshing the page.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-600 dark:text-green-400';
      case 'trialing': return 'text-blue-600 dark:text-blue-400';
      case 'past_due': return 'text-red-600 dark:text-red-400';
      case 'canceled': return 'text-gray-600 dark:text-gray-400';
      default: return 'text-secondary-600 dark:text-secondary-400';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'trialing': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'past_due': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'canceled': return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
      default: return 'bg-secondary-100 text-secondary-800 dark:bg-secondary-900 dark:text-secondary-200';
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Settings & Billing</h1>
        <p className="text-secondary-600 dark:text-secondary-400 mt-1">
          Manage your subscription and billing information
        </p>
      </div>

      {/* Subscription Status Card */}
      <div className="card">
        <div className="card-header">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="card-title">Subscription Status</h3>
              {subscription?.isTrial && (
                <p className="text-sm text-secondary-600 dark:text-secondary-400 mt-1">
                  You're on a free trial - no payment required yet
                </p>
              )}
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadge(subscription?.status || '')}`}>
              {subscription?.isTrial ? '🎉 Free Trial' : subscription?.status === 'active' ? '✓ Paid' : subscription?.status}
            </span>
          </div>
        </div>
        <div className="card-content space-y-6">
          {/* Trial Information */}
          {subscription?.isTrial && (
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <Calendar className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="flex-1">
                  <h4 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-2">
                    Free Trial Active
                  </h4>
                  <p className="text-blue-700 dark:text-blue-300 mb-3">
                    You have <strong>{subscription.trialDaysLeft} days</strong> remaining in your free trial.
                  </p>
                  <p className="text-sm text-blue-600 dark:text-blue-400">
                    Trial ends: {subscription.trialEndsAt ? format(new Date(subscription.trialEndsAt), 'MMMM d, yyyy') : 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Active Subscription */}
          {subscription?.status === 'active' && !subscription?.isTrial && (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
                </div>
                <div className="flex-1">
                  <h4 className="text-lg font-semibold text-green-900 dark:text-green-100 mb-2">
                    Subscription Active
                  </h4>
                  <p className="text-green-700 dark:text-green-300 mb-3">
                    Your subscription is active and in good standing.
                  </p>
                  {subscription.subscriptionEndsAt && (
                    <p className="text-sm text-green-600 dark:text-green-400">
                      Next billing date: {format(new Date(subscription.subscriptionEndsAt), 'MMMM d, yyyy')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Payment Required */}
          {subscription?.needsPayment && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
                </div>
                <div className="flex-1">
                  <h4 className="text-lg font-semibold text-red-900 dark:text-red-100 mb-2">
                    Subscription Required
                  </h4>
                  <p className="text-red-700 dark:text-red-300 mb-4">
                    Your trial has ended. Subscribe now to continue using all features.
                  </p>
                  <button
                    onClick={() => createCheckoutMutation.mutate()}
                    disabled={createCheckoutMutation.isPending}
                    className="btn-primary"
                  >
                    {createCheckoutMutation.isPending ? (
                      <>
                        <Loader className="w-4 h-4 mr-2 animate-spin" />
                        Loading...
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4 mr-2" />
                        Subscribe Now - $19/month
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Plan Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-1">Current Plan</p>
                <p className="text-lg font-semibold text-foreground">
                  {subscription?.isTrial ? 'Free Trial' : 'Professional'}
                </p>
              </div>
              <div>
                <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-1">Price</p>
                <p className="text-lg font-semibold text-foreground">
                  {subscription?.isTrial ? 'Free for 14 days' : '$19/month'}
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-1">Status</p>
                <p className={`text-lg font-semibold ${getStatusColor(subscription?.status || '')}`}>
                  {subscription?.isTrial ? `Active (${subscription.trialDaysLeft} days left)` : subscription?.status === 'active' ? 'Active' : subscription?.status}
                </p>
              </div>
              {subscription?.trialEndsAt && subscription?.isTrial && (
                <div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-1">Trial Ends</p>
                  <p className="text-lg font-semibold text-foreground">
                    {format(new Date(subscription.trialEndsAt), 'MMM d, yyyy')}
                  </p>
                </div>
              )}
              {subscription?.subscriptionEndsAt && !subscription?.isTrial && subscription?.status === 'active' && (
                <div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-1">Next Billing</p>
                  <p className="text-lg font-semibold text-foreground">
                    {format(new Date(subscription.subscriptionEndsAt), 'MMM d, yyyy')}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Features Included */}
          <div>
            <h4 className="font-semibold text-foreground mb-3">
              {subscription?.isTrial ? 'What You Get During Trial:' : 'Features Included:'}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                'Unlimited clients',
                'Unlimited deals & proposals',
                'Email proposal sending',
                'Proposal tracking',
                'Task management',
                'Notes & activities',
                'Analytics & reporting',
                'Email support'
              ].map((feature, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0" />
                  <span className="text-sm text-foreground">{feature}</span>
                </div>
              ))}
            </div>
            {subscription?.isTrial && (
              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  💡 After your trial ends, subscribe for just <strong>$19/month</strong> to keep all these features.
                </p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t border-secondary-200 dark:border-secondary-700">
            {!subscription?.needsPayment && subscription?.hasStripeCustomer ? (
              <button
                onClick={() => createPortalMutation.mutate()}
                disabled={createPortalMutation.isPending}
                className="btn-primary"
              >
                {createPortalMutation.isPending ? (
                  <>
                    <Loader className="w-4 h-4 mr-2 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Manage Subscription
                  </>
                )}
              </button>
            ) : subscription?.isTrial ? (
              <button
                onClick={() => createCheckoutMutation.mutate()}
                disabled={createCheckoutMutation.isPending}
                className="btn-primary"
              >
                {createCheckoutMutation.isPending ? (
                  <>
                    <Loader className="w-4 h-4 mr-2 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4 mr-2" />
                    Subscribe Early - $19/month
                  </>
                )}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Billing Information */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Billing Information</h3>
        </div>
        <div className="card-content">
          <p className="text-secondary-600 dark:text-secondary-400 mb-4">
            All billing is securely processed through Stripe. Click "Manage Subscription" above to:
          </p>
          <ul className="space-y-2 text-sm text-secondary-600 dark:text-secondary-400">
            <li className="flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-primary-500" />
              <span>Update payment method</span>
            </li>
            <li className="flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-primary-500" />
              <span>View billing history and invoices</span>
            </li>
            <li className="flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-primary-500" />
              <span>Cancel subscription</span>
            </li>
            <li className="flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-primary-500" />
              <span>Update billing information</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
