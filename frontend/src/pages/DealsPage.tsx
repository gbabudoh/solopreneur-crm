import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Eye,
  TrendingUp,
  Calendar,
  User,
  X,
  DollarSign,
  Target,
  Award
} from 'lucide-react';
import { apiClient } from '../lib/api';
import toast from 'react-hot-toast';
import type { Deal } from '../types';

export function DealsPage() {
  const [search, setSearch] = useState('');
  const [selectedStage, setSelectedStage] = useState('');
  const [page, setPage] = useState(1);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [newDeal, setNewDeal] = useState<{
    title: string;
    description: string;
    client_id?: number | string;
    value_cents: string;
    stage_key: string;
    probability: string;
    expected_close_date: string;
  }>({
    title: '',
    description: '',
    client_id: undefined,
    value_cents: '',
    stage_key: 'lead',
    probability: '10',
    expected_close_date: '',
  });

  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['deals', { search, stage: selectedStage, page }],
    queryFn: () => apiClient.getDeals({ search, stage: selectedStage, page, limit: 20 }),
  });

  const { data: clientsData, refetch: refetchClients, isLoading: clientsLoading, error: clientsError } = useQuery({
    queryKey: ['clients-list'],
    queryFn: () => apiClient.getClients({ limit: 1000 }),
    retry: (failureCount, error) => {
      // Don't retry on 429 (rate limit) errors
      if (error instanceof Error && error.message.includes('Too many requests')) {
        return false;
      }
      return failureCount < 2; // Only retry 2 times for other errors
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
  });

  const [editDeal, setEditDeal] = useState<{
    title: string;
    description: string;
    client_id?: number | string;
    value_cents: string;
    stage_key: string;
    probability: string;
    expected_close_date: string;
  }>({
    title: '',
    description: '',
    client_id: undefined,
    value_cents: '',
    stage_key: 'lead',
    probability: '10',
    expected_close_date: '',
  });

  const createDealMutation = useMutation({
    mutationFn: (dealData: Partial<Deal>) => apiClient.createDeal(dealData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      toast.success('Deal created successfully');
      setIsAddModalOpen(false);
      setNewDeal({
        title: '',
        description: '',
        client_id: undefined,
        value_cents: '',
        stage_key: 'lead',
        probability: '10',
        expected_close_date: '',
      });
    },
    onError: () => {
      toast.error('Failed to create deal');
    },
  });

  const updateDealMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Deal> }) => apiClient.updateDeal(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      toast.success('Deal updated successfully');
      setIsEditModalOpen(false);
      setSelectedDeal(null);
    },
    onError: () => {
      toast.error('Failed to update deal');
    },
  });

  const handleAddDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeal.title.trim()) {
      toast.error('Deal title is required');
      return;
    }
    if (!newDeal.client_id) {
      toast.error('Please select a client');
      return;
    }
    
    const dealData = {
      ...newDeal,
      client_id: typeof newDeal.client_id === 'string' ? parseInt(newDeal.client_id) : newDeal.client_id,
      value_cents: newDeal.value_cents ? parseInt(newDeal.value_cents) * 100 : 0,
      probability: parseInt(newDeal.probability),
    };
    
    createDealMutation.mutate(dealData);
  };

  const handleEditDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeal) return;
    if (!editDeal.title.trim()) {
      toast.error('Deal title is required');
      return;
    }
    if (!editDeal.client_id) {
      toast.error('Please select a client');
      return;
    }
    
    const dealData = {
      ...editDeal,
      client_id: typeof editDeal.client_id === 'string' ? parseInt(editDeal.client_id) : editDeal.client_id,
      value_cents: editDeal.value_cents ? parseInt(editDeal.value_cents) * 100 : 0,
      probability: parseInt(editDeal.probability),
    };
    
    updateDealMutation.mutate({ id: selectedDeal.id, data: dealData });
  };

  const openEditModal = (deal: Deal) => {
    setSelectedDeal(deal);
    setEditDeal({
      title: deal.title,
      description: deal.description || '',
      client_id: deal.client_id,
      value_cents: deal.value_cents ? (deal.value_cents / 100).toString() : '',
      stage_key: deal.stage_key || 'lead',
      probability: deal.probability?.toString() || '10',
      expected_close_date: deal.expected_close_date || '',
    });
    setIsEditModalOpen(true);
    refetchClients();
  };

  const handleDeleteDeal = async (id: number, title: string) => {
    if (window.confirm(`Are you sure you want to delete "${title}"?`)) {
      try {
        await apiClient.deleteDeal(id);
        toast.success('Deal deleted successfully');
      } catch (error) {
        toast.error('Failed to delete deal');
      }
    }
  };

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
    }).format(cents / 100);
  };

  const getTotalValue = () => {
    if (!data?.deals) return 0;
    return data.deals.reduce((total: number, deal: any) => total + (deal.value_cents || 0), 0);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Deals</h1>
          <p className="text-secondary-600 dark:text-secondary-400">
            Manage your sales pipeline
          </p>
        </div>
        <button 
          className="btn-primary shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105" 
          onClick={() => {
            setIsAddModalOpen(true);
            refetchClients();
          }}
        >
          <Plus className="w-5 h-5 mr-2" />
          New Deal
        </button>
      </div>

      {/* Pipeline Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card bg-gradient-to-br from-emerald-50 to-emerald-100 dark:!bg-card border-emerald-200 dark:border-emerald-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400 mb-2">
                  Total Pipeline
                </p>
                <p className="text-3xl font-bold text-emerald-700 dark:text-emerald-300 break-words">
                  {formatCurrency(getTotalValue())}
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-emerald-500 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>
        <div className="card bg-gradient-to-br from-blue-50 to-blue-100 dark:!bg-card border-blue-200 dark:border-blue-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-2">
                  Active Deals
                </p>
                <p className="text-3xl font-bold text-blue-700 dark:text-blue-300 break-words">
                  {data?.deals?.length || 0}
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                <Target className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>
        <div className="card bg-gradient-to-br from-purple-50 to-purple-100 dark:!bg-card border-purple-200 dark:border-purple-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-purple-600 dark:text-purple-400 mb-2">
                  Avg. Deal Size
                </p>
                <p className="text-3xl font-bold text-purple-700 dark:text-purple-300 break-words">
                  {data?.deals && data.deals.length > 0 
                    ? formatCurrency(getTotalValue() / data.deals.length)
                    : formatCurrency(0)
                  }
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>
        <div className="card bg-gradient-to-br from-amber-50 to-amber-100 dark:!bg-card border-amber-200 dark:border-amber-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-amber-600 dark:text-amber-400 mb-2">
                  Win Rate
                </p>
                <p className="text-3xl font-bold text-amber-700 dark:text-amber-300 break-words">
                  {data?.deals && data.deals.length > 0 
                    ? Math.round((data.deals.filter((d: any) => d.stage_key === 'won').length / data.deals.length) * 100)
                    : 0
                  }%
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-amber-500 rounded-lg flex items-center justify-center">
                <Award className="w-6 h-6 text-white" />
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
            placeholder="Search by deal title, client, or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-11 h-11 text-base"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={selectedStage}
            onChange={(e) => setSelectedStage(e.target.value)}
            className="input min-w-[160px] h-11"
          >
            <option value="">All Stages</option>
            <option value="lead">🎯 Lead</option>
            <option value="qualified">✅ Qualified</option>
            <option value="proposal">📄 Proposal</option>
            <option value="negotiation">🤝 Negotiation</option>
            <option value="won">🏆 Won</option>
            <option value="lost">❌ Lost</option>
          </select>
          <button className="btn-outline h-11 px-4">
            <Filter className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Filter</span>
          </button>
        </div>
      </div>

      {/* Deals Table */}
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
              <p className="text-red-500">Failed to load deals</p>
            </div>
          ) : data?.deals?.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-20 h-20 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-10 h-10 text-primary-600 dark:text-primary-400" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">No deals found</h3>
              <p className="text-secondary-600 dark:text-secondary-400 mb-6">
                {search ? 'Try adjusting your search or filters' : 'Get started by creating your first deal'}
              </p>
              {!search && (
                <button 
                  className="btn-primary shadow-lg hover:shadow-xl transition-all duration-200" 
                  onClick={() => setIsAddModalOpen(true)}
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Create Your First Deal
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-border">
                  <tr>
                    <th className="text-left p-4 font-medium text-secondary-600 dark:text-secondary-400">
                      Deal
                    </th>
                    <th className="text-left p-4 font-medium text-secondary-600 dark:text-secondary-400">
                      Client
                    </th>
                    <th className="text-left p-4 font-medium text-secondary-600 dark:text-secondary-400">
                      Stage
                    </th>
                    <th className="text-left p-4 font-medium text-secondary-600 dark:text-secondary-400">
                      Value
                    </th>
                    <th className="text-left p-4 font-medium text-secondary-600 dark:text-secondary-400">
                      Probability
                    </th>
                    <th className="text-left p-4 font-medium text-secondary-600 dark:text-secondary-400">
                      Close Date
                    </th>
                    <th className="text-right p-4 font-medium text-secondary-600 dark:text-secondary-400">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data?.deals?.map((deal: Deal) => (
                    <tr key={deal.id} className="border-b border-border hover:bg-secondary-50 dark:hover:bg-secondary-800/50">
                      <td className="p-4">
                        <div>
                          <Link
                            to={`/deals/${deal.id}`}
                            className="font-medium text-foreground hover:text-primary-600 dark:hover:text-primary-400"
                          >
                            {deal.title}
                          </Link>
                          {deal.description && (
                            <p className="text-sm text-secondary-600 dark:text-secondary-400 mt-1 line-clamp-1">
                              {deal.description}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center space-x-2">
                          <User className="w-4 h-4 text-secondary-400" />
                          <span className="text-sm text-foreground">
                            {deal.client_name}
                          </span>
                        </div>
                        {deal.client_company && (
                          <p className="text-xs text-secondary-600 dark:text-secondary-400">
                            {deal.client_company}
                          </p>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center space-x-2">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: deal.stage_color }}
                          ></div>
                          <span className="text-sm font-medium text-foreground">
                            {deal.stage_label}
                          </span>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="font-semibold text-foreground">
                          {formatCurrency(deal.value_cents || 0)}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center space-x-2">
                          <div className="w-16 bg-secondary-200 dark:bg-secondary-700 rounded-full h-2">
                            <div 
                              className="bg-primary-500 h-2 rounded-full" 
                              style={{ width: `${deal.probability || 0}%` }}
                            ></div>
                          </div>
                          <span className="text-sm text-foreground">
                            {deal.probability || 0}%
                          </span>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="text-sm text-foreground">
                          {deal.expected_close_date 
                            ? new Date(deal.expected_close_date).toLocaleDateString()
                            : '—'
                          }
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-end space-x-1">
                          <Link
                            to={`/deals/${deal.id}`}
                            className="p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg text-blue-600 dark:text-blue-400 transition-colors"
                            title="View deal"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => openEditModal(deal)}
                            className="p-2 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg text-green-600 dark:text-green-400 transition-colors"
                            title="Edit deal"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteDeal(deal.id, deal.title)}
                            className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-red-600 dark:text-red-400 transition-colors"
                            title="Delete deal"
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
            {data.pagination.total} deals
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

      {/* Add Deal Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 flex items-center justify-center z-[9999] p-4">
          {/* Professional backdrop overlay */}
          <div 
            className="fixed inset-0 top-0 left-0 right-0 bottom-0 bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-md"
            onClick={() => setIsAddModalOpen(false)}
          ></div>
          
          {/* Modal content */}
          <div className="bg-white dark:bg-secondary-900 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto relative z-10 animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-gradient-to-r from-emerald-50 to-blue-50 dark:from-emerald-900/20 dark:to-blue-900/20 rounded-t-xl z-10">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-xl font-semibold text-foreground">Create New Deal</h2>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 hover:bg-white/50 dark:hover:bg-secondary-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddDeal} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Deal Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newDeal.title}
                    onChange={(e) => setNewDeal({ ...newDeal, title: e.target.value })}
                    className="input"
                    placeholder="Website Redesign Project"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Description
                  </label>
                  <textarea
                    value={newDeal.description}
                    onChange={(e) => setNewDeal({ ...newDeal, description: e.target.value })}
                    className="input"
                    rows={3}
                    placeholder="Brief description of the deal..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Client <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={newDeal.client_id || ''}
                    onChange={(e) => setNewDeal({ ...newDeal, client_id: e.target.value ? parseInt(e.target.value) : undefined })}
                    className="input"
                    required
                    disabled={clientsLoading}
                  >
                    <option value="">Select a client</option>
                    {clientsLoading && <option disabled>Loading clients...</option>}
                    {clientsError && (
                      <option disabled value="">
                        Unable to load clients - Please refresh the page
                      </option>
                    )}
                    {!clientsLoading && !clientsError && clientsData?.clients?.length === 0 && (
                      <option disabled value="">
                        No clients available - Add a client first
                      </option>
                    )}
                    {clientsData?.clients?.map((client: any) => (
                      <option key={client.id} value={client.id}>
                        {client.name} {client.company ? `(${client.company})` : ''}
                      </option>
                    ))}
                  </select>
                  {clientsError && (
                    <p className="text-xs text-red-500 mt-1">
                      {clientsError instanceof Error && clientsError.message.includes('Too many requests')
                        ? 'Too many requests. Please wait a moment and refresh the page.'
                        : 'Failed to load clients. Please check your connection and try again.'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Value (£)
                  </label>
                  <input
                    type="number"
                    value={newDeal.value_cents}
                    onChange={(e) => setNewDeal({ ...newDeal, value_cents: e.target.value })}
                    className="input"
                    placeholder="5000"
                    min="0"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Stage
                  </label>
                  <select
                    value={newDeal.stage_key}
                    onChange={(e) => setNewDeal({ ...newDeal, stage_key: e.target.value })}
                    className="input"
                  >
                    <option value="lead">Lead</option>
                    <option value="qualified">Qualified</option>
                    <option value="proposal">Proposal</option>
                    <option value="negotiation">Negotiation</option>
                    <option value="won">Won</option>
                    <option value="lost">Lost</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Probability (%)
                  </label>
                  <input
                    type="number"
                    value={newDeal.probability}
                    onChange={(e) => setNewDeal({ ...newDeal, probability: e.target.value })}
                    className="input"
                    min="0"
                    max="100"
                    placeholder="10"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Expected Close Date
                  </label>
                  <input
                    type="date"
                    value={newDeal.expected_close_date}
                    onChange={(e) => setNewDeal({ ...newDeal, expected_close_date: e.target.value })}
                    className="input"
                  />
                </div>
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
                  disabled={createDealMutation.isPending}
                  className="btn-primary px-6 shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {createDealMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 mr-2" />
                      Create Deal
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Deal Modal - Copy of Add Deal Modal with edit data */}
      {isEditModalOpen && selectedDeal && (
        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 flex items-center justify-center z-[9999] p-4">
          <div 
            className="fixed inset-0 top-0 left-0 right-0 bottom-0 bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-md"
            onClick={() => setIsEditModalOpen(false)}
          ></div>
          
          <div className="bg-white dark:bg-secondary-900 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto relative z-10 animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-t-xl z-10">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                  <Edit className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-xl font-semibold text-foreground">Edit Deal</h2>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 hover:bg-white/50 dark:hover:bg-secondary-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEditDeal} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Deal Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={editDeal.title}
                    onChange={(e) => setEditDeal({ ...editDeal, title: e.target.value })}
                    className="input"
                    placeholder="Website Redesign Project"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Description
                  </label>
                  <textarea
                    value={editDeal.description}
                    onChange={(e) => setEditDeal({ ...editDeal, description: e.target.value })}
                    className="input"
                    rows={3}
                    placeholder="Brief description of the deal..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Client <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={editDeal.client_id}
                    onChange={(e) => setEditDeal({ ...editDeal, client_id: e.target.value })}
                    className="input"
                    required
                  >
                    <option value="">Select a client</option>
                    {clientsData?.clients?.map((client: any) => (
                      <option key={client.id} value={client.id}>
                        {client.name} {client.company ? `(${client.company})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Value (£)
                  </label>
                  <input
                    type="number"
                    value={editDeal.value_cents}
                    onChange={(e) => setEditDeal({ ...editDeal, value_cents: e.target.value })}
                    className="input"
                    placeholder="5000"
                    min="0"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Stage
                  </label>
                  <select
                    value={editDeal.stage_key}
                    onChange={(e) => setEditDeal({ ...editDeal, stage_key: e.target.value })}
                    className="input"
                  >
                    <option value="lead">Lead</option>
                    <option value="qualified">Qualified</option>
                    <option value="proposal">Proposal</option>
                    <option value="negotiation">Negotiation</option>
                    <option value="won">Won</option>
                    <option value="lost">Lost</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Probability (%)
                  </label>
                  <input
                    type="number"
                    value={editDeal.probability}
                    onChange={(e) => setEditDeal({ ...editDeal, probability: e.target.value })}
                    className="input"
                    min="0"
                    max="100"
                    placeholder="10"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Expected Close Date
                  </label>
                  <input
                    type="date"
                    value={editDeal.expected_close_date}
                    onChange={(e) => setEditDeal({ ...editDeal, expected_close_date: e.target.value })}
                    className="input"
                  />
                </div>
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
                  disabled={updateDealMutation.isPending}
                  className="btn-primary px-6 shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updateDealMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      <Edit className="w-4 h-4 mr-2" />
                      Update Deal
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
