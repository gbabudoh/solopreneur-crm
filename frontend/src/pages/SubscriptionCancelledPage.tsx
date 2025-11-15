import { Link } from 'react-router-dom';
import { XCircle } from 'lucide-react';

export function SubscriptionCancelledPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <div className="card text-center">
          <div className="card-content py-12">
            <div className="w-20 h-20 bg-secondary-100 dark:bg-secondary-800 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle className="w-12 h-12 text-secondary-600 dark:text-secondary-400" />
            </div>
            
            <h1 className="text-3xl font-bold text-foreground mb-4">
              Subscription Cancelled
            </h1>
            
            <p className="text-secondary-600 dark:text-secondary-400 mb-6">
              You cancelled the subscription process. No charges have been made to your account.
            </p>

            <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-8">
              You can still subscribe anytime to unlock all features and continue using Solopreneur CRM.
            </p>

            <div className="space-y-3">
              <Link to="/dashboard" className="btn-primary w-full inline-block">
                Back to Dashboard
              </Link>
              <Link to="/settings" className="btn-outline w-full inline-block">
                Try Again
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
