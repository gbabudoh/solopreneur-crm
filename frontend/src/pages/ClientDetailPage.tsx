import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  ArrowLeft, 
  Edit, 
  Mail, 
  Phone, 
  Globe, 
  MapPin, 
  Plus,
  Calendar,
  CheckSquare,
  StickyNote,
  Briefcase
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../lib/api';
import { format } from 'date-fns';
import type { Deal, Activity, Task, Note } from '../types';

export function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const clientId = parseInt(id || '0');

  const { data: client, isLoading, error } = useQuery({
    queryKey: ['client', clientId],
    queryFn: () => apiClient.getClient(clientId),
    enabled: !!clientId,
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

  if (error || !client) {
    return (
      <div className="p-6">
        <div className="text-center">
          <p className="text-red-500">Client not found</p>
          <Link to="/clients" className="btn-primary mt-4">
            Back to Clients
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
            to="/clients"
            className="p-2 hover:bg-secondary-100 dark:hover:bg-secondary-800 rounded-md"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-foreground">{client.name}</h1>
            <p className="text-secondary-600 dark:text-secondary-400">
              {client.company || 'Individual Client'}
            </p>
          </div>
        </div>
        <button className="btn-primary">
          <Edit className="w-4 h-4 mr-2" />
          Edit Client
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contact Information */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Contact Information</h3>
            </div>
            <div className="card-content">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {client.email && (
                  <div className="flex items-center space-x-3">
                    <Mail className="w-5 h-5 text-secondary-400" />
                    <div>
                      <p className="text-sm text-secondary-600 dark:text-secondary-400">Email</p>
                      <a
                        href={`mailto:${client.email}`}
                        className="text-foreground hover:text-primary-600 dark:hover:text-primary-400"
                      >
                        {client.email}
                      </a>
                    </div>
                  </div>
                )}
                {client.phone && (
                  <div className="flex items-center space-x-3">
                    <Phone className="w-5 h-5 text-secondary-400" />
                    <div>
                      <p className="text-sm text-secondary-600 dark:text-secondary-400">Phone</p>
                      <a
                        href={`tel:${client.phone}`}
                        className="text-foreground hover:text-primary-600 dark:hover:text-primary-400"
                      >
                        {client.phone}
                      </a>
                    </div>
                  </div>
                )}
                {client.website && (
                  <div className="flex items-center space-x-3">
                    <Globe className="w-5 h-5 text-secondary-400" />
                    <div>
                      <p className="text-sm text-secondary-600 dark:text-secondary-400">Website</p>
                      <a
                        href={client.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-foreground hover:text-primary-600 dark:hover:text-primary-400"
                      >
                        {client.website}
                      </a>
                    </div>
                  </div>
                )}
                {client.address && (
                  <div className="flex items-center space-x-3">
                    <MapPin className="w-5 h-5 text-secondary-400" />
                    <div>
                      <p className="text-sm text-secondary-600 dark:text-secondary-400">Address</p>
                      <p className="text-foreground">{client.address}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Deals */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="card-title">Deals</h3>
                  <p className="card-description">{client.deals?.length || 0} active deals</p>
                </div>
                <button className="btn-outline">
                  <Plus className="w-4 h-4 mr-2" />
                  New Deal
                </button>
              </div>
            </div>
            <div className="card-content">
              {client.deals && Array.isArray(client.deals) && client.deals.length > 0 ? (
                <div className="space-y-4">
                  {client.deals.map((deal: Deal) => (
                    <div key={deal.id} className="flex items-center justify-between p-4 bg-secondary-50 dark:bg-card rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: deal.stage_color }}
                        ></div>
                        <div>
                          <Link
                            to={`/deals/${deal.id}`}
                            className="font-medium text-foreground hover:text-primary-600 dark:hover:text-primary-400"
                          >
                            {deal.title}
                          </Link>
                          <p className="text-sm text-secondary-600 dark:text-secondary-400">
                            {deal.stage_label}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-foreground">
                          {formatCurrency(deal.value_cents || 0)}
                        </p>
                        <p className="text-sm text-secondary-600 dark:text-secondary-400">
                          {deal.probability}% probability
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Briefcase className="w-12 h-12 text-secondary-400 mx-auto mb-3" />
                  <p className="text-secondary-600 dark:text-secondary-400">No deals yet</p>
                  <p className="text-sm text-secondary-500 dark:text-secondary-500">
                    Create your first deal for this client
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Activities */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Recent Activities</h3>
            </div>
            <div className="card-content">
              {client.activities && Array.isArray(client.activities) && client.activities.length > 0 ? (
                <div className="space-y-4">
                  {client.activities.map((activity: Activity) => (
                    <div key={activity.id} className="flex items-start space-x-3">
                      <div className="w-2 h-2 bg-primary-500 rounded-full mt-2"></div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">
                          {activity.summary}
                        </p>
                        <p className="text-xs text-secondary-600 dark:text-secondary-400">
                          {activity.type} • {format(new Date(activity.happened_at), 'MMM d, yyyy')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Calendar className="w-12 h-12 text-secondary-400 mx-auto mb-3" />
                  <p className="text-secondary-600 dark:text-secondary-400">No activities yet</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Client Info */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Client Details</h3>
            </div>
            <div className="card-content space-y-4">
              <div>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">Source</p>
                <p className="text-foreground">{client.source || '—'}</p>
              </div>
              <div>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">Status</p>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  client.status === 'active' 
                    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                    : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                }`}>
                  {client.status}
                </span>
              </div>
              <div>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">Created</p>
                <p className="text-foreground">
                  {format(new Date(client.created_at), 'MMM d, yyyy')}
                </p>
              </div>
              {client.tags && (
                <div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-2">Tags</p>
                  <div className="flex flex-wrap gap-1">
                    {client.tags.split(',').map((tag: string, index: number) => (
                      <span
                        key={index}
                        className="px-2 py-1 text-xs bg-secondary-100 dark:bg-secondary-700 text-secondary-700 dark:text-secondary-300 rounded"
                      >
                        {tag.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Open Tasks */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <h3 className="card-title">Open Tasks</h3>
                <button className="btn-outline">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="card-content">
              {client.tasks && Array.isArray(client.tasks) && client.tasks.length > 0 ? (
                <div className="space-y-3">
                  {client.tasks.map((task: Task) => (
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
                  <p className="text-sm text-secondary-600 dark:text-secondary-400">No open tasks</p>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="card-title">Notes</h3>
                  <p className="card-description">{client.notes?.length || 0} notes</p>
                </div>
                <button className="btn-outline">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="card-content">
              {client.notes && Array.isArray(client.notes) && client.notes.length > 0 ? (
                <div className="space-y-3">
                  {(client.notes as Note[]).slice(0, 3).map((note: Note) => (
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
