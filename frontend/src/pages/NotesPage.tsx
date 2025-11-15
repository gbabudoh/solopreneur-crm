import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Eye,
  StickyNote,
  User,
  Building,
  Calendar,
  X,
  FileText,
  Lock,
  BookOpen
} from 'lucide-react';
import { apiClient } from '../lib/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import type { Note } from '../types';

export function NotesPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [newNote, setNewNote] = useState({
    title: '',
    content: '',
    client_id: '',
    deal_id: '',
    is_private: false,
  });
  const [editNote, setEditNote] = useState({
    title: '',
    content: '',
    client_id: '',
    deal_id: '',
    is_private: false,
  });

  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['notes', { page }],
    queryFn: () => apiClient.getNotes({ page, limit: 20 }),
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

  const { data: dealsData, refetch: refetchDeals } = useQuery({
    queryKey: ['deals-list'],
    queryFn: () => apiClient.getDeals({ limit: 1000 }),
  });

  const createNoteMutation = useMutation({
    mutationFn: (noteData: Partial<Note>) => apiClient.createNote(noteData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      toast.success('Note created successfully');
      setIsAddModalOpen(false);
      setNewNote({
        title: '',
        content: '',
        client_id: '',
        deal_id: '',
        is_private: false,
      });
    },
    onError: () => {
      toast.error('Failed to create note');
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Note> }) => apiClient.updateNote(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      toast.success('Note updated successfully');
      setIsEditModalOpen(false);
      setSelectedNote(null);
    },
    onError: () => {
      toast.error('Failed to update note');
    },
  });

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.content.trim()) {
      toast.error('Note content is required');
      return;
    }
    
    const noteData: any = {
      title: newNote.title || undefined,
      content: newNote.content,
      is_private: newNote.is_private,
    };
    
    if (newNote.client_id) {
      noteData.client_id = parseInt(newNote.client_id);
    }
    if (newNote.deal_id) {
      noteData.deal_id = parseInt(newNote.deal_id);
    }
    
    createNoteMutation.mutate(noteData);
  };

  const handleEditNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNote) return;
    if (!editNote.content.trim()) {
      toast.error('Note content is required');
      return;
    }
    
    const noteData: any = {
      title: editNote.title || undefined,
      content: editNote.content,
      is_private: editNote.is_private,
    };
    
    if (editNote.client_id) {
      noteData.client_id = parseInt(editNote.client_id);
    }
    if (editNote.deal_id) {
      noteData.deal_id = parseInt(editNote.deal_id);
    }
    
    updateNoteMutation.mutate({ id: selectedNote.id, data: noteData });
  };

  const openViewModal = (note: Note) => {
    setSelectedNote(note);
    setIsViewModalOpen(true);
  };

  const openEditModal = (note: Note) => {
    setSelectedNote(note);
    setEditNote({
      title: note.title || '',
      content: note.content,
      client_id: note.client_id?.toString() || '',
      deal_id: note.deal_id?.toString() || '',
      is_private: note.is_private || false,
    });
    setIsEditModalOpen(true);
    refetchClients();
    refetchDeals();
  };

  const handleDeleteNote = async (id: number, title: string) => {
    if (window.confirm(`Are you sure you want to delete "${title || 'this note'}"?`)) {
      try {
        await apiClient.deleteNote(id);
        toast.success('Note deleted successfully');
      } catch (error) {
        toast.error('Failed to delete note');
      }
    }
  };

  const truncateText = (text: string, maxLength: number = 150) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Notes</h1>
          <p className="text-secondary-600 dark:text-secondary-400">
            Capture and organize your thoughts
          </p>
        </div>
        <button 
          className="btn-primary shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105" 
          onClick={() => {
            setIsAddModalOpen(true);
            refetchClients();
            refetchDeals();
          }}
        >
          <Plus className="w-5 h-5 mr-2" />
          New Note
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card bg-gradient-to-br from-amber-50 to-amber-100 dark:!bg-card border-amber-200 dark:border-amber-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-amber-600 dark:text-amber-400 mb-2">
                  Total Notes
                </p>
                <p className="text-3xl font-bold text-amber-700 dark:text-amber-300 break-words">
                  {data?.pagination?.total || 0}
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-amber-500 rounded-lg flex items-center justify-center">
                <FileText className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>
        <div className="card bg-gradient-to-br from-purple-50 to-purple-100 dark:!bg-card border-purple-200 dark:border-purple-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-purple-600 dark:text-purple-400 mb-2">
                  Private Notes
                </p>
                <p className="text-3xl font-bold text-purple-700 dark:text-purple-300 break-words">
                  {data?.notes?.filter((n: any) => n.is_private).length || 0}
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                <Lock className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>
        <div className="card bg-gradient-to-br from-blue-50 to-blue-100 dark:!bg-card border-blue-200 dark:border-blue-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-2">
                  With Clients
                </p>
                <p className="text-3xl font-bold text-blue-700 dark:text-blue-300 break-words">
                  {data?.notes?.filter((n: any) => n.client_id).length || 0}
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                <User className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>
        <div className="card bg-gradient-to-br from-green-50 to-green-100 dark:!bg-card border-green-200 dark:border-green-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-green-600 dark:text-green-400 mb-2">
                  With Deals
                </p>
                <p className="text-3xl font-bold text-green-700 dark:text-green-300 break-words">
                  {data?.notes?.filter((n: any) => n.deal_id).length || 0}
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                <Building className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-secondary-400" />
          <input
            type="text"
            placeholder="Search by title or content..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-11 h-11 text-base"
          />
        </div>
        <button className="btn-outline h-11 px-4">
          <Filter className="w-4 h-4 mr-2" />
          <span className="hidden sm:inline">Filter</span>
        </button>
      </div>

      {/* Notes Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="card-content">
                <div className="h-4 bg-secondary-200 dark:bg-secondary-700 rounded w-3/4 mb-3"></div>
                <div className="space-y-2">
                  <div className="h-3 bg-secondary-200 dark:bg-secondary-700 rounded w-full"></div>
                  <div className="h-3 bg-secondary-200 dark:bg-secondary-700 rounded w-5/6"></div>
                  <div className="h-3 bg-secondary-200 dark:bg-secondary-700 rounded w-4/6"></div>
                </div>
                <div className="h-3 bg-secondary-200 dark:bg-secondary-700 rounded w-1/3 mt-4"></div>
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <p className="text-red-500">Failed to load notes</p>
        </div>
      ) : data?.notes?.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-20 h-20 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <StickyNote className="w-10 h-10 text-primary-600 dark:text-primary-400" />
          </div>
          <h3 className="text-xl font-semibold text-foreground mb-2">No notes found</h3>
          <p className="text-secondary-600 dark:text-secondary-400 mb-6">
            {search ? 'Try adjusting your search' : 'Get started by creating your first note'}
          </p>
          {!search && (
            <button 
              className="btn-primary shadow-lg hover:shadow-xl transition-all duration-200" 
              onClick={() => setIsAddModalOpen(true)}
            >
              <Plus className="w-5 h-5 mr-2" />
              Create Your First Note
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data?.notes?.map((note: Note) => (
            <div key={note.id} className="card group hover:shadow-xl transition-all duration-200 border-l-4 border-l-amber-400">
              <div className="card-content">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-2 flex-1">
                    <BookOpen className="w-5 h-5 text-amber-500 flex-shrink-0" />
                    <h3 className="font-semibold text-foreground line-clamp-2">
                      {note.title || 'Untitled Note'}
                    </h3>
                  </div>
                  <div className="flex items-center space-x-1 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => openViewModal(note)}
                      className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg text-blue-600 dark:text-blue-400 transition-colors"
                      title="View note"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => openEditModal(note)}
                      className="p-1.5 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg text-green-600 dark:text-green-400 transition-colors"
                      title="Edit note"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteNote(note.id, note.title || 'Untitled Note')}
                      className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-red-600 dark:text-red-400 transition-colors"
                      title="Delete note"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-4 line-clamp-4 leading-relaxed">
                  {truncateText(note.content)}
                </p>

                <div className="space-y-2 text-xs text-secondary-500 dark:text-secondary-400 pt-3 border-t border-secondary-200 dark:border-secondary-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-3 h-3" />
                      <span>{format(new Date(note.created_at), 'MMM d, yyyy')}</span>
                    </div>
                    {note.is_private && (
                      <span className="px-2 py-1 bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200 rounded-full text-xs font-medium flex items-center space-x-1">
                        <Lock className="w-3 h-3" />
                        <span>Private</span>
                      </span>
                    )}
                  </div>

                  {(note.client_name || note.deal_title) && (
                    <div className="flex flex-wrap gap-2">
                      {note.client_name && (
                        <div className="flex items-center space-x-1 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded">
                          <User className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                          <span className="text-blue-700 dark:text-blue-300">{note.client_name}</span>
                        </div>
                      )}
                      {note.deal_title && (
                        <div className="flex items-center space-x-1 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded">
                          <Building className="w-3 h-3 text-green-600 dark:text-green-400" />
                          <span className="text-green-700 dark:text-green-300">{note.deal_title}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {data?.pagination && data.pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-secondary-600 dark:text-secondary-400">
            Showing {((data.pagination.page - 1) * data.pagination.limit) + 1} to{' '}
            {Math.min(data.pagination.page * data.pagination.limit, data.pagination.total)} of{' '}
            {data.pagination.total} notes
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

      {/* Add Note Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 flex items-center justify-center z-[9999] p-4">
          {/* Professional backdrop overlay */}
          <div 
            className="fixed inset-0 top-0 left-0 right-0 bottom-0 bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-md"
            onClick={() => setIsAddModalOpen(false)}
          ></div>
          
          {/* Modal content */}
          <div className="bg-white dark:bg-secondary-900 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto relative z-10 animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 rounded-t-xl z-10">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center">
                  <StickyNote className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-xl font-semibold text-foreground">Create New Note</h2>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 hover:bg-white/50 dark:hover:bg-secondary-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddNote} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Title (Optional)
                </label>
                <input
                  type="text"
                  value={newNote.title}
                  onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                  className="input"
                  placeholder="Meeting notes, Ideas, etc."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Content <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={newNote.content}
                  onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
                  className="input"
                  rows={8}
                  placeholder="Write your note here..."
                  required
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Related Client (Optional)
                  </label>
                  <select
                    value={newNote.client_id || ''}
                    onChange={(e) => setNewNote({ ...newNote, client_id: e.target.value ? parseInt(e.target.value) : undefined })}
                    className="input"
                    disabled={clientsLoading}
                  >
                    <option value="">None</option>
                    {clientsLoading && <option disabled>Loading clients...</option>}
                    {clientsError && (
                      <option disabled value="">
                        Unable to load clients
                      </option>
                    )}
                    {!clientsLoading && !clientsError && clientsData?.clients?.length === 0 && (
                      <option disabled value="">
                        No clients available
                      </option>
                    )}
                    {clientsData?.clients?.map((client: any) => (
                      <option key={client.id} value={client.id}>
                        {client.name} {client.company ? `(${client.company})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Related Deal (Optional)
                  </label>
                  <select
                    value={newNote.deal_id}
                    onChange={(e) => setNewNote({ ...newNote, deal_id: e.target.value })}
                    className="input"
                  >
                    <option value="">None</option>
                    {dealsData?.deals?.map((deal: any) => (
                      <option key={deal.id} value={deal.id}>
                        {deal.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_private"
                  checked={newNote.is_private}
                  onChange={(e) => setNewNote({ ...newNote, is_private: e.target.checked })}
                  className="w-4 h-4 text-primary-600 border-secondary-300 rounded focus:ring-primary-500"
                />
                <label htmlFor="is_private" className="ml-2 text-sm text-foreground">
                  Mark as private
                </label>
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
                  disabled={createNoteMutation.isPending}
                  className="btn-primary px-6 shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {createNoteMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 mr-2" />
                      Create Note
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Note Modal */}
      {isViewModalOpen && selectedNote && (
        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 flex items-center justify-center z-[9999] p-4">
          <div 
            className="fixed inset-0 top-0 left-0 right-0 bottom-0 bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-md"
            onClick={() => setIsViewModalOpen(false)}
          ></div>
          
          <div className="bg-white dark:bg-secondary-900 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto relative z-10">
            <div className="flex items-center justify-between p-6 border-b border-border bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 rounded-t-xl">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center">
                  <Eye className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-xl font-semibold text-foreground">{selectedNote.title || 'Untitled Note'}</h2>
              </div>
              <button
                onClick={() => setIsViewModalOpen(false)}
                className="p-2 hover:bg-white/50 dark:hover:bg-secondary-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="prose dark:prose-invert max-w-none">
                <p className="whitespace-pre-wrap text-foreground">{selectedNote.content}</p>
              </div>
              <div className="pt-4 border-t border-border space-y-2 text-sm">
                {selectedNote.client_name && (
                  <div className="flex items-center space-x-2">
                    <User className="w-4 h-4 text-secondary-400" />
                    <span className="text-foreground">Client: {selectedNote.client_name}</span>
                  </div>
                )}
                {selectedNote.deal_title && (
                  <div className="flex items-center space-x-2">
                    <Building className="w-4 h-4 text-secondary-400" />
                    <span className="text-foreground">Deal: {selectedNote.deal_title}</span>
                  </div>
                )}
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-secondary-400" />
                  <span className="text-foreground">Created: {format(new Date(selectedNote.created_at), 'MMM d, yyyy')}</span>
                </div>
                {selectedNote.is_private && (
                  <div className="flex items-center space-x-2">
                    <Lock className="w-4 h-4 text-purple-500" />
                    <span className="text-purple-600 dark:text-purple-400">Private Note</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Note Modal */}
      {isEditModalOpen && selectedNote && (
        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 flex items-center justify-center z-[9999] p-4">
          <div 
            className="fixed inset-0 top-0 left-0 right-0 bottom-0 bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-md"
            onClick={() => setIsEditModalOpen(false)}
          ></div>
          
          <div className="bg-white dark:bg-secondary-900 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto relative z-10">
            <div className="flex items-center justify-between p-6 border-b border-border bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-t-xl">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                  <Edit className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-xl font-semibold text-foreground">Edit Note</h2>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 hover:bg-white/50 dark:hover:bg-secondary-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEditNote} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Title (Optional)
                </label>
                <input
                  type="text"
                  value={editNote.title}
                  onChange={(e) => setEditNote({ ...editNote, title: e.target.value })}
                  className="input"
                  placeholder="Meeting notes, Ideas, etc."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Content <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={editNote.content}
                  onChange={(e) => setEditNote({ ...editNote, content: e.target.value })}
                  className="input"
                  rows={8}
                  placeholder="Write your note here..."
                  required
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Related Client (Optional)
                  </label>
                  <select
                    value={editNote.client_id}
                    onChange={(e) => setEditNote({ ...editNote, client_id: e.target.value })}
                    className="input"
                  >
                    <option value="">None</option>
                    {clientsData?.clients?.map((client: any) => (
                      <option key={client.id} value={client.id}>
                        {client.name} {client.company ? `(${client.company})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Related Deal (Optional)
                  </label>
                  <select
                    value={editNote.deal_id}
                    onChange={(e) => setEditNote({ ...editNote, deal_id: e.target.value })}
                    className="input"
                  >
                    <option value="">None</option>
                    {dealsData?.deals?.map((deal: any) => (
                      <option key={deal.id} value={deal.id}>
                        {deal.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="edit_is_private"
                  checked={editNote.is_private}
                  onChange={(e) => setEditNote({ ...editNote, is_private: e.target.checked })}
                  className="w-4 h-4 text-primary-600 border-secondary-300 rounded focus:ring-primary-500"
                />
                <label htmlFor="edit_is_private" className="ml-2 text-sm text-foreground">
                  Mark as private
                </label>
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
                  disabled={updateNoteMutation.isPending}
                  className="btn-primary px-6 shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updateNoteMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      <Edit className="w-4 h-4 mr-2" />
                      Update Note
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
