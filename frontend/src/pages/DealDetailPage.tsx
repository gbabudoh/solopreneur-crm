import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Edit,
  User,
  Plus,
  CheckSquare,
  StickyNote,
  Activity as ActivityIcon,
  FileText,
  Send,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../lib/api';
import { format } from 'date-fns';
import type { Activity, Task, Note, Proposal } from '../types';

export function DealDetailPage() {
  const { id } = useParams<{ id: string }>();
  const dealId = parseInt(id || '0');

  const { data: deal, isLoading, error } = useQuery({
    queryKey: ['deal', dealId],
    queryFn: () => apiClient.getDeal(dealId),
    enabled: !!dealId,
  });

  const { data: proposalsData } = useQuery({
    queryKey: ['proposals', dealId],
    queryFn: () => apiClient.getProposals({ dealId, limit: 100 }),
    enabled: !!dealId,
  });

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
    }).format(cents / 100);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-secondary-200 dark:bg-secondary-700 rounded w-1/3"></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="h-32 bg-secondary-200 dark:bg-secondary-700 rounded"></div>
              <div className="h-48 bg-secondary-200 dark:bg-secondary-700 rounded"></div>
            </div>
            <div className="space-y-4">
              <div className="h-48 bg-secondary-200 dark:bg-secondary-700 rounded"></div>
              <div className="h-32 bg-secondary-200 dark:bg-secondary-700 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !deal) {
    return (
      <div className="p-6">
        <div className="text-center">
          <p className="text-red-500">Deal not found</p>
          <Link to="/deals" className="btn-primary mt-4">
            Back to Deals
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link
            to="/deals"
            className="p-2 hover:bg-secondary-100 dark:hover:bg-secondary-800 rounded-md"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-foreground">{deal.title}</h1>
            <p className="text-secondary-600 dark:text-secondary-400">
              {formatCurrency(deal.value_cents || 0)} • {deal.stage_label}
            </p>
          </div>
        </div>
        <button className="btn-primary">
          <Edit className="w-4 h-4 mr-2" />
          Edit Deal
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Deal Information */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Deal Information</h3>
            </div>
            <div className="card-content">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-2">Value</p>
                  <p className="text-2xl font-bold text-foreground">
                    {formatCurrency(deal.value_cents || 0)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-2">Probability</p>
                  <div className="flex items-center space-x-3">
                    <div className="w-24 bg-secondary-200 dark:bg-secondary-700 rounded-full h-3">
                      <div
                        className="bg-primary-500 h-3 rounded-full"
                        style={{ width: `${deal.probability || 0}%` }}
                      ></div>
                    </div>
                    <span className="text-lg font-semibold text-foreground">
                      {deal.probability || 0}%
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-2">Expected Close Date</p>
                  <p className="text-foreground">
                    {deal.expected_close_date
                      ? format(new Date(deal.expected_close_date), 'MMM d, yyyy')
                      : 'Not set'
                    }
                  </p>
                </div>
                <div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-2">Status</p>
                  <span className={`px-3 py-1 text-sm rounded-full ${deal.status === 'open'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                      : deal.status === 'won'
                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                        : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                    }`}>
                    {deal.status}
                  </span>
                </div>
              </div>
              {deal.description && (
                <div className="mt-6">
                  <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-2">Description</p>
                  <p className="text-foreground">{deal.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* Client Information */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Client Information</h3>
            </div>
            <div className="card-content">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center">
                  <User className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                </div>
                <div>
                  <Link
                    to={`/clients/${deal.client_id}`}
                    className="text-lg font-semibold text-foreground hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    {deal.client_name}
                  </Link>
                  {deal.client_company && (
                    <p className="text-secondary-600 dark:text-secondary-400">
                      {deal.client_company}
                    </p>
                  )}
                  {deal.client_email && (
                    <p className="text-sm text-secondary-600 dark:text-secondary-400">
                      {deal.client_email}
                    </p>
                  )}
                  {deal.client_phone && (
                    <p className="text-sm text-secondary-600 dark:text-secondary-400">
                      {deal.client_phone}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Proposals */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="card-title">Proposals</h3>
                  <p className="card-description">{proposalsData?.proposals?.length || 0} proposals</p>
                </div>
                <Link to="/proposals" className="btn-outline">
                  <Plus className="w-4 h-4 mr-2" />
                  New Proposal
                </Link>
              </div>
            </div>
            <div className="card-content">
              {proposalsData?.proposals && proposalsData.proposals.length > 0 ? (
                <div className="space-y-4">
                  {proposalsData.proposals.map((proposal: Proposal) => (
                    <div key={proposal.id} className="p-4 bg-secondary-50 dark:bg-card rounded-lg">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <Link
                            to="/proposals"
                            className="font-medium text-foreground hover:text-primary-600 dark:hover:text-primary-400"
                          >
                            {proposal.title}
                          </Link>
                          <p className="text-sm text-secondary-600 dark:text-secondary-400 mt-1">
                            {formatCurrency(proposal.value_cents)}
                          </p>
                        </div>
                        <span className={`px-2 py-1 text-xs rounded-full flex items-center gap-1 ${
                          proposal.status === 'draft' ? 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200' :
                          proposal.status === 'sent' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                          proposal.status === 'viewed' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' :
                          proposal.status === 'accepted' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                          'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                        }`}>
                          {proposal.status === 'sent' && <Send className="w-3 h-3" />}
                          {proposal.status === 'accepted' && <CheckCircle className="w-3 h-3" />}
                          {proposal.status === 'rejected' && <XCircle className="w-3 h-3" />}
                          {proposal.status.charAt(0).toUpperCase() + proposal.status.slice(1)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-secondary-600 dark:text-secondary-400">
                        <span>Created {format(new Date(proposal.created_at), 'MMM d, yyyy')}</span>
                        {proposal.sent_at && (
                          <span>Sent {format(new Date(proposal.sent_at), 'MMM d, yyyy')}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <FileText className="w-12 h-12 text-secondary-400 mx-auto mb-3" />
                  <p className="text-secondary-600 dark:text-secondary-400">No proposals yet</p>
                  <p className="text-sm text-secondary-500 dark:text-secondary-500 mb-4">
                    Create a proposal for this deal
                  </p>
                  <Link to="/proposals" className="btn-primary inline-flex items-center">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Proposal
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Activities Timeline */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="card-title">Activities</h3>
                  <p className="card-description">{deal.activities?.length || 0} activities</p>
                </div>
                <button className="btn-outline">
                  <Plus className="w-4 h-4 mr-2" />
                  Log Activity
                </button>
              </div>
            </div>
            <div className="card-content">
              {deal.activities && deal.activities.length > 0 ? (
                <div className="space-y-4">
                  {deal.activities.map((activity: Activity) => (
                    <div key={activity.id} className="flex items-start space-x-3">
                      <div className="w-2 h-2 bg-primary-500 rounded-full mt-2"></div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">
                          {activity.summary}
                        </p>
                        {activity.description && (
                          <p className="text-sm text-secondary-600 dark:text-secondary-400 mt-1">
                            {activity.description}
                          </p>
                        )}
                        <p className="text-xs text-secondary-600 dark:text-secondary-400 mt-1">
                          {activity.type} • {format(new Date(activity.happened_at), 'MMM d, yyyy h:mm a')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <ActivityIcon className="w-12 h-12 text-secondary-400 mx-auto mb-3" />
                  <p className="text-secondary-600 dark:text-secondary-400">No activities yet</p>
                  <p className="text-sm text-secondary-500 dark:text-secondary-500">
                    Log your first activity for this deal
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Deal Stats */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Deal Statistics</h3>
            </div>
            <div className="card-content space-y-4">
              <div>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">Created</p>
                <p className="text-foreground">
                  {format(new Date(deal.created_at), 'MMM d, yyyy')}
                </p>
              </div>
              <div>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">Last Updated</p>
                <p className="text-foreground">
                  {format(new Date(deal.updated_at), 'MMM d, yyyy')}
                </p>
              </div>
              {deal.actual_close_date && (
                <div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400">Closed</p>
                  <p className="text-foreground">
                    {format(new Date(deal.actual_close_date), 'MMM d, yyyy')}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Pipeline Stage */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Pipeline Stage</h3>
            </div>
            <div className="card-content">
              <div className="flex items-center space-x-3">
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: deal.stage_color }}
                ></div>
                <span className="font-medium text-foreground">{deal.stage_label}</span>
              </div>
              <div className="mt-4">
                <button className="btn-outline w-full">
                  Move to Next Stage
                </button>
              </div>
            </div>
          </div>

          {/* Tasks */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <h3 className="card-title">Tasks</h3>
                <button className="btn-outline">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="card-content">
              {deal.tasks && deal.tasks.length > 0 ? (
                <div className="space-y-3">
                  {deal.tasks.map((task: Task) => (
                    <div key={task.id} className="flex items-center space-x-3">
                      <CheckSquare className="w-4 h-4 text-primary-500" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {task.title}
                        </p>
                        {task.due_date && (
                          <p className="text-xs text-secondary-600 dark:text-secondary-400">
                            Due {format(new Date(task.due_date), 'MMM d')}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4">
                  <CheckSquare className="w-8 h-8 text-secondary-400 mx-auto mb-2" />
                  <p className="text-sm text-secondary-600 dark:text-secondary-400">No tasks yet</p>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <h3 className="card-title">Notes</h3>
                <button className="btn-outline">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="card-content">
              {deal.notes && deal.notes.length > 0 ? (
                <div className="space-y-3">
                  {deal.notes.slice(0, 3).map((note: Note) => (
                    <div key={note.id} className="p-3 bg-secondary-50 dark:bg-card rounded-lg">
                      <p className="text-sm text-foreground line-clamp-2">
                        {note.content}
                      </p>
                      <p className="text-xs text-secondary-600 dark:text-secondary-400 mt-1">
                        {format(new Date(note.created_at), 'MMM d')}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4">
                  <StickyNote className="w-8 h-8 text-secondary-400 mx-auto mb-2" />
                  <p className="text-sm text-secondary-600 dark:text-secondary-400">No notes yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
