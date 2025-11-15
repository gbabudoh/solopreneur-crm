import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';

export function SubscriptionSuccessPage() {
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect to dashboard after 5 seconds
    const timer = setTimeout(() => {
      navigate('/dashboard');
    }, 5000);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <div className="card text-center">
          <div className="card-content py-12">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-12 h-12 text-green-600 dark:text-green-400" />
            </div>
            
            <h1 className="text-3xl font-bold text-foreground mb-4">
              Welcome to Solopreneur CRM!
            </h1>
            
            <p className="text-secondary-600 dark:text-secondary-400 mb-6">
              Your subscription has been activated successfully. You now have full access to all features.
            </p>

            <div className="bg-secondary-50 dark:bg-secondary-900 rounded-lg p-6 mb-6">
              <h3 className="font-semibold text-foreground mb-3">What's included:</h3>
              <ul className="text-sm text-secondary-600 dark:text-secondary-400 space-y-2 text-left">
                <li>✓ Unlimited clients and deals</li>
                <li>✓ Professional proposal sending</li>
                <li>✓ Email tracking and analytics</li>
                <li>✓ Task and note management</li>
                <li>✓ Priority email support</li>
              </ul>
            </div>

            <div className="space-y-3">
              <Link to="/dashboard" className="btn-primary w-full inline-block">
                Go to Dashboard
              </Link>
              <Link to="/settings" className="btn-outline w-full inline-block">
                View Subscription Details
              </Link>
            </div>

            <p className="text-xs text-secondary-500 dark:text-secondary-500 mt-6">
              Redirecting to dashboard in 5 seconds...
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
