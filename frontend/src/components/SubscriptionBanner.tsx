import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Calendar, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useAuthStore } from '../store/auth';

export function SubscriptionBanner() {
  const [dismissed, setDismissed] = useState(false);
  const { token } = useAuthStore();

  const { data: subscription } = useQuery({
    queryKey: ['subscription'],
    queryFn: async () => {
      if (!token) return null;
      
      const response = await fetch('http://localhost:4000/api/subscription/status', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!token,
    refetchInterval: 60000, // Refetch every minute
  });

  if (!subscription || dismissed) return null;

  // Show banner if trial is ending soon (3 days or less) or if payment is needed
  const showBanner = (subscription.isTrial && subscription.trialDaysLeft <= 3) || subscription.needsPayment;

  if (!showBanner) return null;

  return (
    <div className={`${
      subscription.needsPayment 
        ? 'bg-red-600' 
        : 'bg-blue-600'
    } text-white`}>
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 flex-1">
            {subscription.needsPayment ? (
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
            ) : (
              <Calendar className="w-5 h-5 flex-shrink-0" />
            )}
            <div className="flex-1">
              {subscription.needsPayment ? (
                <p className="text-sm font-medium">
                  Your trial has ended. Subscribe now to continue using all features.
                </p>
              ) : (
                <p className="text-sm font-medium">
                  Your free trial ends in <strong>{subscription.trialDaysLeft} {subscription.trialDaysLeft === 1 ? 'day' : 'days'}</strong>. 
                  Subscribe now for just $19/month.
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <Link
              to="/settings"
              className="px-4 py-2 bg-white text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-50 transition-colors"
            >
              {subscription.needsPayment ? 'Subscribe Now' : 'View Details'}
            </Link>
            {!subscription.needsPayment && (
              <button
                onClick={() => setDismissed(true)}
                className="p-1 hover:bg-white/20 rounded transition-colors"
                aria-label="Dismiss"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
