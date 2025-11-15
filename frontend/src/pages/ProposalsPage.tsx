import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Plus, 
  FileText, 
  Send, 
  Eye, 
  CheckCircle, 
  XCircle,
  Edit,
  Trash2,
  Calendar,
  DollarSign,
  X,
  Copy
} from 'lucide-react';
import { apiClient } from '../lib/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import type { Proposal, Client, Deal } from '../types';

interface ProposalFormData {
  deal_id: number;
  client_id: number;
  title: string;
  description: string;
  value_cents: number;
  currency: string;
  valid_until: string;
  terms: string;
  deliverables: string;
  payment_terms: string;
}

export function ProposalsPage() {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [proposalToDelete, setProposalToDelete] = useState<Proposal | null>(null);
  
  const [formData, setFormData] = useState<ProposalFormData>({
    deal_id: 0,
    client_id: 0,
    title: '',
    description: '',
    value_cents: 0,
    currency: 'GBP',
    valid_until: '',
    terms: '',
    deliverables: '',
    payment_terms: ''
  });
  
  const queryClient = useQueryClient();

  // Fetch clients and deals for dropdowns
  const { data: clientsData } = useQuery({
    queryKey: ['clients'],
    queryFn: () => apiClient.getClients({ limit: 1000 }),
  });

  const { data: dealsData } = useQuery({
    queryKey: ['deals'],
    queryFn: () => apiClient.getDeals({ limit: 1000 }),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['proposals', statusFilter],
    queryFn: () => apiClient.getProposals({
      status: statusFilter === 'all' ? undefined : statusFilter,
      limit: 100
    }),
  });

  const createMutation = useMutation({
    mutationFn: (data: Partial<Proposal>) => apiClient.createProposal(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      setShowCreateModal(false);
      resetForm();
      toast.success('Proposal created successfully');
    },
    onError: () => {
      toast.error('Failed to create proposal');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Proposal> }) => 
      apiClient.updateProposal(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      setShowEditModal(false);
      setSelectedProposal(null);
      toast.success('Proposal updated successfully');
    },
    onError: () => {
      toast.error('Failed to update proposal');
    },
  });

  const sendMutation = useMutation({
    mutationFn: (id: number) => apiClient.sendProposal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      toast.success('Proposal sent successfully');
    },
    onError: () => {
      toast.error('Failed to send proposal');
    },
  });

  const acceptMutation = useMutation({
    mutationFn: (id: number) => apiClient.acceptProposal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      toast.success('Proposal accepted');
    },
    onError: () => {
      toast.error('Failed to accept proposal');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) => 
      apiClient.rejectProposal(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      setShowRejectModal(false);
      setRejectionReason('');
      setSelectedProposal(null);
      toast.success('Proposal rejected');
    },
    onError: () => {
      toast.error('Failed to reject proposal');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiClient.deleteProposal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      toast.success('Proposal deleted');
    },
    onError: () => {
      toast.error('Failed to delete proposal');
    },
  });

  const resetForm = () => {
    setFormData({
      deal_id: 0,
      client_id: 0,
      title: '',
      description: '',
      value_cents: 0,
      currency: 'GBP',
      valid_until: '',
      terms: '',
      deliverables: '',
      payment_terms: ''
    });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.deal_id || !formData.client_id || !formData.title) {
      toast.error('Please fill in all required fields');
      return;
    }
    createMutation.mutate(formData);
  };

  const handleEdit = (proposal: Proposal) => {
    setSelectedProposal(proposal);
    setFormData({
      deal_id: proposal.deal_id,
      client_id: proposal.client_id,
      title: proposal.title,
      description: proposal.description || '',
      value_cents: proposal.value_cents,
      currency: proposal.currency,
      valid_until: proposal.valid_until || '',
      terms: proposal.terms || '',
      deliverables: proposal.deliverables || '',
      payment_terms: proposal.payment_terms || ''
    });
    setShowEditModal(true);
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProposal) return;
    updateMutation.mutate({ id: selectedProposal.id, data: formData });
  };

  const handleReject = () => {
    if (!selectedProposal) return;
    rejectMutation.mutate({ id: selectedProposal.id, reason: rejectionReason });
  };

  const handleDelete = () => {
    if (!proposalToDelete) return;
    deleteMutation.mutate(proposalToDelete.id);
    setShowDeleteModal(false);
    setProposalToDelete(null);
  };

  const handleDuplicate = (proposal: Proposal) => {
    setFormData({
      deal_id: proposal.deal_id,
      client_id: proposal.client_id,
      title: `${proposal.title} (Copy)`,
      description: proposal.description || '',
      value_cents: proposal.value_cents,
      currency: proposal.currency,
      valid_until: '',
      terms: proposal.terms || '',
      deliverables: proposal.deliverables || '',
      payment_terms: proposal.payment_terms || ''
    });
    setShowCreateModal(true);
  };

  const clients = clientsData?.clients || [];
  const deals = dealsData?.deals || [];

  // Auto-populate client when deal is selected
  useEffect(() => {
    if (formData.deal_id && deals.length > 0) {
      const selectedDeal = deals.find((d: Deal) => d.id === formData.deal_id);
      if (selectedDeal && selectedDeal.client_id) {
        setFormData(prev => ({ ...prev, client_id: selectedDeal.client_id }));
      }
    }
  }, [formData.deal_id, deals]);

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
    }).format(cents / 100);
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      draft: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
      sent: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      viewed: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
      accepted: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      rejected: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
    };
    return styles[status as keyof typeof styles] || styles.draft;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent': return <Send className="w-4 h-4" />;
      case 'viewed': return <Eye className="w-4 h-4" />;
      case 'accepted': return <CheckCircle className="w-4 h-4" />;
      case 'rejected': return <XCircle className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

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

  const proposals = data?.proposals || [];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Proposals</h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            {proposals.length} {proposals.length === 1 ? 'proposal' : 'proposals'} • Manage and track your proposals
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Proposal
        </button>
      </div>

      {/* Stats Cards */}
      {proposals.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card">
            <div className="card-content">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400">Total Value</p>
                  <p className="text-2xl font-bold text-foreground">
                    {formatCurrency(proposals.reduce((sum, p) => sum + p.value_cents, 0))}
                  </p>
                </div>
                <DollarSign className="w-8 h-8 text-primary-500" />
              </div>
            </div>
          </div>
          
          <div className="card">
            <div className="card-content">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400">Sent</p>
                  <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {proposals.filter(p => p.status === 'sent' || p.status === 'viewed').length}
                  </p>
                </div>
                <Send className="w-8 h-8 text-blue-500" />
              </div>
            </div>
          </div>
          
          <div className="card">
            <div className="card-content">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400">Accepted</p>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {proposals.filter(p => p.status === 'accepted').length}
                  </p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-500" />
              </div>
            </div>
          </div>
          
          <div className="card">
            <div className="card-content">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400">Win Rate</p>
                  <p className="text-2xl font-bold text-foreground">
                    {proposals.filter(p => p.status === 'accepted' || p.status === 'rejected').length > 0
                      ? Math.round((proposals.filter(p => p.status === 'accepted').length / 
                          proposals.filter(p => p.status === 'accepted' || p.status === 'rejected').length) * 100)
                      : 0}%
                  </p>
                </div>
                <FileText className="w-8 h-8 text-primary-500" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'draft', 'sent', 'viewed', 'accepted', 'rejected'].map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              statusFilter === status
                ? 'bg-primary-600 text-white'
                : 'bg-secondary-100 dark:bg-secondary-800 text-secondary-700 dark:text-secondary-300 hover:bg-secondary-200 dark:hover:bg-secondary-700'
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
            {status !== 'all' && (
              <span className="ml-2 px-2 py-0.5 bg-white/20 rounded-full text-xs">
                {proposals.filter(p => p.status === status).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Proposals Grid */}
      {proposals.length === 0 ? (
        <div className="card">
          <div className="card-content">
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-secondary-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No proposals yet
              </h3>
              <p className="text-secondary-600 dark:text-secondary-400 mb-4">
                Create your first proposal to get started
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn-primary"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Proposal
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {proposals.map((proposal) => (
            <div key={proposal.id} className="card hover:shadow-lg transition-shadow">
              <div className="card-content">
                {/* Status Badge */}
                <div className="flex items-center justify-between mb-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusBadge(proposal.status)}`}>
                    {getStatusIcon(proposal.status)}
                    {proposal.status.charAt(0).toUpperCase() + proposal.status.slice(1)}
                  </span>
                  <div className="flex gap-1">
                    {proposal.status === 'draft' && (
                      <button
                        onClick={() => sendMutation.mutate(proposal.id)}
                        className="p-2 hover:bg-secondary-100 dark:hover:bg-secondary-800 rounded-md text-blue-600 dark:text-blue-400"
                        title="Send Proposal"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    )}
                    {(proposal.status === 'draft' || proposal.status === 'sent') && (
                      <button
                        onClick={() => handleEdit(proposal)}
                        className="p-2 hover:bg-secondary-100 dark:hover:bg-secondary-800 rounded-md text-blue-600 dark:text-blue-400"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                    )}
                    {proposal.status === 'sent' && (
                      <>
                        <button
                          onClick={() => acceptMutation.mutate(proposal.id)}
                          className="p-2 hover:bg-secondary-100 dark:hover:bg-secondary-800 rounded-md text-green-600 dark:text-green-400"
                          title="Accept"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedProposal(proposal);
                            setShowRejectModal(true);
                          }}
                          className="p-2 hover:bg-secondary-100 dark:hover:bg-secondary-800 rounded-md text-red-600 dark:text-red-400"
                          title="Reject"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => {
                        setProposalToDelete(proposal);
                        setShowDeleteModal(true);
                      }}
                      className="p-2 hover:bg-secondary-100 dark:hover:bg-secondary-800 rounded-md text-red-600 dark:text-red-400"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Proposal Info */}
                <h3 className="text-lg font-semibold text-foreground mb-2 line-clamp-2">
                  {proposal.title}
                </h3>
                
                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-secondary-600 dark:text-secondary-400">
                    <span className="font-medium">{proposal.client_name}</span>
                    {proposal.client_company && (
                      <span className="ml-1">• {proposal.client_company}</span>
                    )}
                  </div>
                  
                  {proposal.deal_title && (
                    <div className="text-sm text-secondary-600 dark:text-secondary-400">
                      Deal: {proposal.deal_title}
                    </div>
                  )}
                </div>

                {/* Value */}
                <div className="flex items-center justify-between mb-4 p-3 bg-secondary-50 dark:bg-secondary-900 rounded-lg">
                  <div className="flex items-center text-secondary-600 dark:text-secondary-400">
                    <DollarSign className="w-4 h-4 mr-1" />
                    <span className="text-sm">Value</span>
                  </div>
                  <span className="text-lg font-bold text-foreground">
                    {formatCurrency(proposal.value_cents)}
                  </span>
                </div>

                {/* Dates */}
                <div className="space-y-2 text-xs text-secondary-600 dark:text-secondary-400">
                  <div className="flex items-center">
                    <Calendar className="w-3 h-3 mr-1" />
                    Created: {format(new Date(proposal.created_at), 'MMM d, yyyy')}
                  </div>
                  {proposal.valid_until && (
                    <div className="flex items-center">
                      <Calendar className="w-3 h-3 mr-1" />
                      Valid until: {format(new Date(proposal.valid_until), 'MMM d, yyyy')}
                    </div>
                  )}
                  {proposal.sent_at && (
                    <div className="flex items-center text-blue-600 dark:text-blue-400">
                      <Send className="w-3 h-3 mr-1" />
                      Sent: {format(new Date(proposal.sent_at), 'MMM d, yyyy')}
                    </div>
                  )}
                  {proposal.accepted_at && (
                    <div className="flex items-center text-green-600 dark:text-green-400">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Accepted: {format(new Date(proposal.accepted_at), 'MMM d, yyyy')}
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => {
                      setSelectedProposal(proposal);
                      setShowViewModal(true);
                    }}
                    className="flex-1 btn-outline"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    View
                  </button>
                  <button
                    onClick={() => handleDuplicate(proposal)}
                    className="px-3 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800 transition-colors"
                    title="Duplicate"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal Placeholder */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-secondary-900 rounded-lg max-w-2xl w-full p-6">
            <h2 className="text-2xl font-bold text-foreground mb-4">Create Proposal</h2>
            <p className="text-secondary-600 dark:text-secondary-400 mb-4">
              Proposal creation form coming soon...
            </p>
            <button
              onClick={() => setShowCreateModal(false)}
              className="btn-outline"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-secondary-900 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-primary-600 to-primary-700 text-white p-6 rounded-t-lg">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Create New Proposal</h2>
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    resetForm();
                  }}
                  className="text-white hover:bg-white/20 rounded-full p-2"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            
            <form onSubmit={handleCreate} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Client Selection */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Client <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.client_id}
                    onChange={(e) => setFormData({ ...formData, client_id: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                    required
                  >
                    <option value={0}>Select a client</option>
                    {clients.map((client: Client) => (
                      <option key={client.id} value={client.id}>
                        {client.name} {client.company && `(${client.company})`}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Deal Selection */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Deal <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.deal_id}
                    onChange={(e) => setFormData({ ...formData, deal_id: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                    required
                  >
                    <option value={0}>Select a deal</option>
                    {deals.map((deal: Deal) => (
                      <option key={deal.id} value={deal.id}>
                        {deal.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Proposal Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                  placeholder="e.g., Website Redesign Proposal"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                  placeholder="Describe the proposal overview..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Value */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Value (£)
                  </label>
                  <input
                    type="number"
                    value={formData.value_cents / 100}
                    onChange={(e) => setFormData({ ...formData, value_cents: Math.round(parseFloat(e.target.value || '0') * 100) })}
                    step="0.01"
                    min="0"
                    className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                    placeholder="0.00"
                  />
                </div>

                {/* Valid Until */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Valid Until
                  </label>
                  <input
                    type="date"
                    value={formData.valid_until}
                    onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
                    className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                  />
                </div>
              </div>

              {/* Deliverables */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Deliverables
                </label>
                <textarea
                  value={formData.deliverables}
                  onChange={(e) => setFormData({ ...formData, deliverables: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                  placeholder="List what will be delivered..."
                />
              </div>

              {/* Terms */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Terms & Conditions
                </label>
                <textarea
                  value={formData.terms}
                  onChange={(e) => setFormData({ ...formData, terms: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                  placeholder="Enter terms and conditions..."
                />
              </div>

              {/* Payment Terms */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Payment Terms
                </label>
                <textarea
                  value={formData.payment_terms}
                  onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                  placeholder="e.g., 50% upfront, 50% on completion"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 justify-end pt-4 border-t border-secondary-200 dark:border-secondary-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    resetForm();
                  }}
                  className="btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="btn-primary"
                >
                  {createMutation.isPending ? 'Creating...' : 'Create Proposal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedProposal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-secondary-900 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 rounded-t-lg">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Edit Proposal</h2>
                <button
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedProposal(null);
                    resetForm();
                  }}
                  className="text-white hover:bg-white/20 rounded-full p-2"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            
            <form onSubmit={handleUpdate} className="p-6 space-y-6">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Proposal Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Value */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Value (£)
                  </label>
                  <input
                    type="number"
                    value={formData.value_cents / 100}
                    onChange={(e) => setFormData({ ...formData, value_cents: Math.round(parseFloat(e.target.value || '0') * 100) })}
                    step="0.01"
                    min="0"
                    className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                  />
                </div>

                {/* Valid Until */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Valid Until
                  </label>
                  <input
                    type="date"
                    value={formData.valid_until}
                    onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
                    className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                  />
                </div>
              </div>

              {/* Deliverables */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Deliverables
                </label>
                <textarea
                  value={formData.deliverables}
                  onChange={(e) => setFormData({ ...formData, deliverables: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                />
              </div>

              {/* Terms */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Terms & Conditions
                </label>
                <textarea
                  value={formData.terms}
                  onChange={(e) => setFormData({ ...formData, terms: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                />
              </div>

              {/* Payment Terms */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Payment Terms
                </label>
                <textarea
                  value={formData.payment_terms}
                  onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 justify-end pt-4 border-t border-secondary-200 dark:border-secondary-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedProposal(null);
                    resetForm();
                  }}
                  className="btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="btn-primary"
                >
                  {updateMutation.isPending ? 'Updating...' : 'Update Proposal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && proposalToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-secondary-900 rounded-lg max-w-md w-full">
            <div className="bg-gradient-to-r from-red-600 to-red-700 text-white p-6 rounded-t-lg">
              <h2 className="text-2xl font-bold">Delete Proposal</h2>
            </div>
            
            <div className="p-6 space-y-4">
              <p className="text-secondary-600 dark:text-secondary-400">
                Are you sure you want to delete "{proposalToDelete.title}"? This action cannot be undone.
              </p>

              <div className="flex gap-3 justify-end pt-4 border-t border-secondary-200 dark:border-secondary-700">
                <button
                  onClick={() => {
                    setShowDeleteModal(false);
                    setProposalToDelete(null);
                  }}
                  className="btn-outline"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleteMutation.isPending}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  {deleteMutation.isPending ? 'Deleting...' : 'Delete Proposal'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedProposal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-secondary-900 rounded-lg max-w-md w-full">
            <div className="bg-gradient-to-r from-red-600 to-red-700 text-white p-6 rounded-t-lg">
              <h2 className="text-2xl font-bold">Reject Proposal</h2>
            </div>
            
            <div className="p-6 space-y-4">
              <p className="text-secondary-600 dark:text-secondary-400">
                Are you sure you want to reject "{selectedProposal.title}"?
              </p>
              
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Reason for Rejection (Optional)
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 border border-secondary-300 dark:border-secondary-700 rounded-lg bg-white dark:bg-secondary-800 text-foreground"
                  placeholder="Enter reason..."
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-secondary-200 dark:border-secondary-700">
                <button
                  onClick={() => {
                    setShowRejectModal(false);
                    setRejectionReason('');
                    setSelectedProposal(null);
                  }}
                  className="btn-outline"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  disabled={rejectMutation.isPending}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  {rejectMutation.isPending ? 'Rejecting...' : 'Reject Proposal'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {showViewModal && selectedProposal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-secondary-900 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-primary-600 to-primary-700 text-white p-6 rounded-t-lg">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">{selectedProposal.title}</h2>
                <button
                  onClick={() => setShowViewModal(false)}
                  className="text-white hover:bg-white/20 rounded-full p-2"
                >
                  ×
                </button>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Client Info */}
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Client</h3>
                <p className="text-secondary-600 dark:text-secondary-400">
                  {selectedProposal.client_name}
                  {selectedProposal.client_company && ` • ${selectedProposal.client_company}`}
                </p>
                {selectedProposal.client_email && (
                  <p className="text-sm text-secondary-600 dark:text-secondary-400">
                    {selectedProposal.client_email}
                  </p>
                )}
              </div>

              {/* Description */}
              {selectedProposal.description && (
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">Description</h3>
                  <p className="text-secondary-600 dark:text-secondary-400 whitespace-pre-wrap">
                    {selectedProposal.description}
                  </p>
                </div>
              )}

              {/* Deliverables */}
              {selectedProposal.deliverables && (
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">Deliverables</h3>
                  <p className="text-secondary-600 dark:text-secondary-400 whitespace-pre-wrap">
                    {selectedProposal.deliverables}
                  </p>
                </div>
              )}

              {/* Terms */}
              {selectedProposal.terms && (
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">Terms & Conditions</h3>
                  <p className="text-secondary-600 dark:text-secondary-400 whitespace-pre-wrap">
                    {selectedProposal.terms}
                  </p>
                </div>
              )}

              {/* Payment Terms */}
              {selectedProposal.payment_terms && (
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">Payment Terms</h3>
                  <p className="text-secondary-600 dark:text-secondary-400 whitespace-pre-wrap">
                    {selectedProposal.payment_terms}
                  </p>
                </div>
              )}

              {/* Value */}
              <div className="bg-secondary-50 dark:bg-secondary-800 p-4 rounded-lg">
                <h3 className="text-lg font-semibold text-foreground mb-2">Total Value</h3>
                <p className="text-3xl font-bold text-primary-600 dark:text-primary-400">
                  {formatCurrency(selectedProposal.value_cents)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
