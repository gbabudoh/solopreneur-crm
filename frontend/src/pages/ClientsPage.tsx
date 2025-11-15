import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Eye,
  Mail,
  Phone,
  Building,
  X,
  TrendingUp,
  DollarSign,
  Users
} from 'lucide-react';
import { apiClient } from '../lib/api';
import toast from 'react-hot-toast';
import type { Client } from '../types';

export function ClientsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedTag, setSelectedTag] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [newClient, setNewClient] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    tags: '',
  });
  const [editClient, setEditClient] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    tags: '',
  });

  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['clients', { search, page, tag: selectedTag }],
    queryFn: () => apiClient.getClients({ search, page, limit: 20, tag: selectedTag }),
  });

  const createClientMutation = useMutation({
    mutationFn: (clientData: Partial<Client>) => apiClient.createClient(clientData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['clients-list'] }); // Also invalidate the dropdown list
      toast.success('Client added successfully');
      setIsAddModalOpen(false);
      setNewClient({ name: '', email: '', phone: '', company: '', tags: '' });
    },
    onError: () => {
      toast.error('Failed to add client');
    },
  });

  const updateClientMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Client> }) => apiClient.updateClient(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast.success('Client updated successfully');
      setIsEditModalOpen(false);
      setSelectedClient(null);
    },
    onError: () => {
      toast.error('Failed to update client');
    },
  });

  const handleAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClient.name.trim()) {
      toast.error('Client name is required');
      return;
    }
    createClientMutation.mutate(newClient);
  };

  const handleEditClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;
    if (!editClient.name.trim()) {
      toast.error('Client name is required');
      return;
    }
    updateClientMutation.mutate({ id: selectedClient.id, data: editClient });
  };

  const openEditModal = (client: Client) => {
    setSelectedClient(client);
    setEditClient({
      name: client.name,
      email: client.email || '',
      phone: client.phone || '',
      company: client.company || '',
      tags: client.tags || '',
    });
    setIsEditModalOpen(true);
  };

  const handleDeleteClient = async (id: number, name: string) => {
    if (window.confirm(`Are you sure you want to delete ${name}?`)) {
      try {
        await apiClient.deleteClient(id);
        toast.success('Client deleted successfully');
        // The query will automatically refetch due to React Query
      } catch (error) {
        toast.error('Failed to delete client');
      }
    }
  };

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
    }).format(cents / 100);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Clients</h1>
          <p className="text-secondary-600 dark:text-secondary-400">
            Manage your client relationships
          </p>
        </div>
        <button 
          className="btn-primary shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105" 
          onClick={() => setIsAddModalOpen(true)}
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Client
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card bg-gradient-to-br from-blue-50 to-blue-100 dark:!bg-card border-blue-200 dark:border-blue-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-2">
                  Total Clients
                </p>
                <p className="text-3xl font-bold text-blue-700 dark:text-blue-300 break-words">
                  {data?.pagination?.total || 0}
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                <Building className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>
        <div className="card bg-gradient-to-br from-green-50 to-green-100 dark:!bg-card border-green-200 dark:border-green-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-green-600 dark:text-green-400 mb-2">
                  Active Deals
                </p>
                <p className="text-3xl font-bold text-green-700 dark:text-green-300 break-words">
                  {data?.clients?.reduce((sum: number, c: any) => sum + (c.deal_count || 0), 0) || 0}
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>
        <div className="card bg-gradient-to-br from-purple-50 to-purple-100 dark:!bg-card border-purple-200 dark:border-purple-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-purple-600 dark:text-purple-400 mb-2">
                  Total Value
                </p>
                <p className="text-3xl font-bold text-purple-700 dark:text-purple-300 break-words">
                  {formatCurrency(data?.clients?.reduce((sum: number, c: any) => sum + (c.total_value_cents || 0), 0) || 0)}
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>
        <div className="card bg-gradient-to-br from-orange-50 to-orange-100 dark:!bg-card border-orange-200 dark:border-orange-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-orange-600 dark:text-orange-400 mb-2">
                  This Month
                </p>
                <p className="text-3xl font-bold text-orange-700 dark:text-orange-300 break-words">
                  +{data?.clients?.filter((c: any) => {
                    const created = new Date(c.created_at);
                    const now = new Date();
                    return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
                  }).length || 0}
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-secondary-400" />
          <input
            type="text"
            placeholder="Search by name, email, company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-11 h-11 text-base"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
            className="input min-w-[140px] h-11"
          >
            <option value="">All Tags</option>
            <option value="lead">🎯 Lead</option>
            <option value="customer">✅ Customer</option>
            <option value="prospect">👀 Prospect</option>
          </select>
          <button className="btn-outline h-11 px-4">
            <Filter className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Filter</span>
          </button>
        </div>
      </div>

      {/* Clients Table */}
      <div className="card">
        <div className="card-content p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center space-x-4">
                  <div className="w-10 h-10 bg-secondary-200 dark:bg-secondary-700 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-secondary-200 dark:bg-secondary-700 rounded w-1/4"></div>
                    <div className="h-3 bg-secondary-200 dark:bg-secondary-700 rounded w-1/2"></div>
                  </div>
                  <div className="h-4 bg-secondary-200 dark:bg-secondary-700 rounded w-16"></div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="p-6 text-center">
              <p className="text-red-500">Failed to load clients</p>
            </div>
          ) : data?.clients?.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-20 h-20 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <Building className="w-10 h-10 text-primary-600 dark:text-primary-400" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">No clients found</h3>
              <p className="text-secondary-600 dark:text-secondary-400 mb-6">
                {search ? 'Try adjusting your search or filters' : 'Get started by adding your first client'}
              </p>
              {!search && (
                <button 
                  className="btn-primary shadow-lg hover:shadow-xl transition-all duration-200" 
                  onClick={() => setIsAddModalOpen(true)}
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Add Your First Client
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>
                    <th className="text-left p-4 font-medium text-secondary-600 dark:text-secondary-400">
                      Client
                    </th>
                    <th className="text-left p-4 font-medium text-secondary-600 dark:text-secondary-400">
                      Company
                    </th>
                    <th className="text-left p-4 font-medium text-secondary-600 dark:text-secondary-400">
                      Contact
                    </th>
                    <th className="text-left p-4 font-medium text-secondary-600 dark:text-secondary-400">
                      Deals
                    </th>
                    <th className="text-left p-4 font-medium text-secondary-600 dark:text-secondary-400">
                      Value
                    </th>
                    <th className="text-right p-4 font-medium text-secondary-600 dark:text-secondary-400">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data?.clients?.map((client: Client) => (
                    <tr key={client.id} className="border-b border-border hover:bg-secondary-50 dark:hover:bg-secondary-800/50">
                      <td className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-primary-600 dark:text-primary-400">
                              {client.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <Link
                              to={`/clients/${client.id}`}
                              className="font-medium text-foreground hover:text-primary-600 dark:hover:text-primary-400"
                            >
                              {client.name}
                            </Link>
                            {client.tags && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {client.tags.split(',').slice(0, 2).map((tag: string, index: number) => (
                                  <span
                                    key={index}
                                    className="px-2 py-1 text-xs bg-secondary-100 dark:bg-secondary-700 text-secondary-700 dark:text-secondary-300 rounded"
                                  >
                                    {tag.trim()}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center space-x-2">
                          <Building className="w-4 h-4 text-secondary-400" />
                          <span className="text-sm text-foreground">
                            {client.company || '—'}
                          </span>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          {client.email && (
                            <div className="flex items-center space-x-2">
                              <Mail className="w-3 h-3 text-secondary-400" />
                              <span className="text-sm text-foreground">{client.email}</span>
                            </div>
                          )}
                          {client.phone && (
                            <div className="flex items-center space-x-2">
                              <Phone className="w-3 h-3 text-secondary-400" />
                              <span className="text-sm text-foreground">{client.phone}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="text-sm font-medium text-foreground">
                          {client.deal_count || 0}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="text-sm font-medium text-foreground">
                          {formatCurrency(client.total_value_cents || 0)}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-end space-x-1">
                          <Link
                            to={`/clients/${client.id}`}
                            className="p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg text-blue-600 dark:text-blue-400 transition-colors"
                            title="View client"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => openEditModal(client)}
                            className="p-2 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg text-green-600 dark:text-green-400 transition-colors"
                            title="Edit client"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteClient(client.id, client.name)}
                            className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-red-600 dark:text-red-400 transition-colors"
                            title="Delete client"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Pagination */}
      {data?.pagination && data.pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-secondary-600 dark:text-secondary-400">
            Showing {((data.pagination.page - 1) * data.pagination.limit) + 1} to{' '}
            {Math.min(data.pagination.page * data.pagination.limit, data.pagination.total)} of{' '}
            {data.pagination.total} clients
          </p>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
              className="btn-outline disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-sm text-foreground">
              Page {page} of {data.pagination.pages}
            </span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page === data.pagination.pages}
              className="btn-outline disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Add Client Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 flex items-center justify-center z-[9999] p-4">
          {/* Professional backdrop overlay */}
          <div 
            className="fixed inset-0 top-0 left-0 right-0 bottom-0 bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-md"
            onClick={() => setIsAddModalOpen(false)}
          ></div>
          
          {/* Modal content */}
          <div className="bg-white dark:bg-secondary-900 rounded-xl shadow-2xl max-w-md w-full relative z-10 animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between p-6 border-b border-border bg-gradient-to-r from-primary-50 to-blue-50 dark:from-primary-900/20 dark:to-blue-900/20 rounded-t-xl">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-primary-500 rounded-lg flex items-center justify-center">
                  <Building className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-xl font-semibold text-foreground">Add New Client</h2>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 hover:bg-white/50 dark:hover:bg-secondary-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddClient} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newClient.name}
                  onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
                  className="input"
                  placeholder="John Doe"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={newClient.email}
                  onChange={(e) => setNewClient({ ...newClient, email: e.target.value })}
                  className="input"
                  placeholder="john@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Phone
                </label>
                <input
                  type="tel"
                  value={newClient.phone}
                  onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })}
                  className="input"
                  placeholder="+44 20 1234 5678"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Company
                </label>
                <input
                  type="text"
                  value={newClient.company}
                  onChange={(e) => setNewClient({ ...newClient, company: e.target.value })}
                  className="input"
                  placeholder="Acme Corp"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Tags
                </label>
                <input
                  type="text"
                  value={newClient.tags}
                  onChange={(e) => setNewClient({ ...newClient, tags: e.target.value })}
                  className="input"
                  placeholder="lead, prospect (comma-separated)"
                />
              </div>
              <div className="flex items-center justify-end space-x-3 pt-6 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="btn-outline px-6"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createClientMutation.isPending}
                  className="btn-primary px-6 shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {createClientMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Adding...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 mr-2" />
                      Add Client
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Client Modal */}
      {isEditModalOpen && selectedClient && (
        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 flex items-center justify-center z-[9999] p-4">
          <div 
            className="fixed inset-0 top-0 left-0 right-0 bottom-0 bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-md"
            onClick={() => setIsEditModalOpen(false)}
          ></div>
          
          <div className="bg-white dark:bg-secondary-900 rounded-xl shadow-2xl max-w-md w-full relative z-10 animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between p-6 border-b border-border bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-t-xl">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                  <Edit className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-xl font-semibold text-foreground">Edit Client</h2>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 hover:bg-white/50 dark:hover:bg-secondary-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEditClient} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editClient.name}
                  onChange={(e) => setEditClient({ ...editClient, name: e.target.value })}
                  className="input"
                  placeholder="John Doe"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={editClient.email}
                  onChange={(e) => setEditClient({ ...editClient, email: e.target.value })}
                  className="input"
                  placeholder="john@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Phone
                </label>
                <input
                  type="tel"
                  value={editClient.phone}
                  onChange={(e) => setEditClient({ ...editClient, phone: e.target.value })}
                  className="input"
                  placeholder="+44 20 1234 5678"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Company
                </label>
                <input
                  type="text"
                  value={editClient.company}
                  onChange={(e) => setEditClient({ ...editClient, company: e.target.value })}
                  className="input"
                  placeholder="Acme Corp"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Tags
                </label>
                <input
                  type="text"
                  value={editClient.tags}
                  onChange={(e) => setEditClient({ ...editClient, tags: e.target.value })}
                  className="input"
                  placeholder="lead, prospect (comma-separated)"
                />
              </div>
              <div className="flex items-center justify-end space-x-3 pt-6 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="btn-outline px-6"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateClientMutation.isPending}
                  className="btn-primary px-6 shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updateClientMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      <Edit className="w-4 h-4 mr-2" />
                      Update Client
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
