import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Plus, 
  Search, 
  Filter, 
  CheckSquare, 
  Clock, 
  AlertCircle,
  Calendar,
  User,
  Building,
  X,
  ListTodo,
  CheckCircle2,
  Trash2,
  Edit,
  Eye
} from 'lucide-react';
import { apiClient } from '../lib/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import type { Task } from '../types';

export function TasksPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [due, setDue] = useState('');
  const [page, setPage] = useState(1);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    priority: 'medium',
    due_date: '',
    client_id: '',
    deal_id: '',
  });
  const [editTask, setEditTask] = useState({
    title: '',
    description: '',
    priority: 'medium',
    due_date: '',
    client_id: '',
    deal_id: '',
  });

  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['tasks', { status, due, page }],
    queryFn: () => apiClient.getTasks({ status, due, page, limit: 20 }),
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

  const createTaskMutation = useMutation({
    mutationFn: (taskData: Partial<Task>) => apiClient.createTask(taskData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task created successfully');
      setIsAddModalOpen(false);
      setNewTask({
        title: '',
        description: '',
        priority: 'medium',
        due_date: '',
        client_id: '',
        deal_id: '',
      });
    },
    onError: () => {
      toast.error('Failed to create task');
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Task> }) => apiClient.updateTask(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task updated successfully');
      setIsEditModalOpen(false);
      setSelectedTask(null);
    },
    onError: () => {
      toast.error('Failed to update task');
    },
  });

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title.trim()) {
      toast.error('Task title is required');
      return;
    }
    
    const taskData: any = {
      title: newTask.title,
      description: newTask.description,
      priority: newTask.priority,
      due_date: newTask.due_date || undefined,
    };
    
    if (newTask.client_id) {
      taskData.client_id = parseInt(newTask.client_id);
    }
    if (newTask.deal_id) {
      taskData.deal_id = parseInt(newTask.deal_id);
    }
    
    createTaskMutation.mutate(taskData);
  };

  const handleEditTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    if (!editTask.title.trim()) {
      toast.error('Task title is required');
      return;
    }
    
    const taskData: any = {
      title: editTask.title,
      description: editTask.description,
      priority: editTask.priority,
      due_date: editTask.due_date || undefined,
    };
    
    if (editTask.client_id) {
      taskData.client_id = parseInt(editTask.client_id);
    }
    if (editTask.deal_id) {
      taskData.deal_id = parseInt(editTask.deal_id);
    }
    
    updateTaskMutation.mutate({ id: selectedTask.id, data: taskData });
  };

  const openEditModal = (task: Task) => {
    setSelectedTask(task);
    setEditTask({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      due_date: task.due_date || '',
      client_id: task.client_id?.toString() || '',
      deal_id: task.deal_id?.toString() || '',
    });
    setIsEditModalOpen(true);
  };

  const handleCompleteTask = async (id: number) => {
    try {
      await apiClient.completeTask(id);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task completed!');
    } catch (error) {
      toast.error('Failed to complete task');
    }
  };

  const handleDeleteTask = async (id: number, title: string) => {
    if (window.confirm(`Are you sure you want to delete "${title}"?`)) {
      try {
        await apiClient.deleteTask(id);
        queryClient.invalidateQueries({ queryKey: ['tasks'] });
        toast.success('Task deleted successfully');
      } catch (error) {
        toast.error('Failed to delete task');
      }
    }
  };

  const handleExtendDeadline = (task: Task) => {
    const currentDate = task.due_date ? new Date(task.due_date) : new Date();
    const extendDays = prompt('Extend deadline by how many days?', '7');
    
    if (extendDays && !isNaN(parseInt(extendDays))) {
      const newDate = new Date(currentDate);
      newDate.setDate(newDate.getDate() + parseInt(extendDays));
      
      apiClient.updateTask(task.id, {
        due_date: newDate.toISOString().split('T')[0]
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ['tasks'] });
        toast.success(`Deadline extended by ${extendDays} days`);
      }).catch(() => {
        toast.error('Failed to extend deadline');
      });
    }
  };

  const handleReopenTask = async (id: number) => {
    if (window.confirm('Reopen this completed task?')) {
      try {
        await apiClient.updateTask(id, { status: 'open' });
        queryClient.invalidateQueries({ queryKey: ['tasks'] });
        toast.success('Task reopened');
      } catch (error) {
        toast.error('Failed to reopen task');
      }
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const isOverdue = (dueDate: string) => {
    return new Date(dueDate) < new Date() && new Date(dueDate).toDateString() !== new Date().toDateString();
  };

  const getTaskProgress = (task: Task) => {
    if (task.status === 'done') return 100;
    if (!task.due_date) return 0;
    
    const now = new Date().getTime();
    const created = new Date(task.created_at).getTime();
    const due = new Date(task.due_date).getTime();
    
    if (now >= due) return 100; // Overdue
    if (now <= created) return 0; // Not started
    
    const totalTime = due - created;
    const elapsed = now - created;
    return Math.min(Math.round((elapsed / totalTime) * 100), 95); // Cap at 95% until completed
  };

  const getTaskStatusLabel = (task: Task) => {
    if (task.status === 'done') return { label: 'Completed', color: 'text-green-600 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-900/30' };
    if (!task.due_date) return { label: 'No Deadline', color: 'text-gray-600 dark:text-gray-400', bg: 'bg-gray-100 dark:bg-gray-900/30' };
    
    const progress = getTaskProgress(task);
    if (progress === 0) return { label: 'Not Started', color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900/30' };
    if (progress >= 100 && task.status === 'open') return { label: 'Overdue', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900/30' };
    return { label: 'In Progress', color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-100 dark:bg-orange-900/30' };
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Tasks</h1>
          <p className="text-secondary-600 dark:text-secondary-400">
            Manage your tasks and to-dos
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
          New Task
        </button>
      </div>

      {/* Task Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card bg-gradient-to-br from-blue-50 to-blue-100 dark:!bg-card border-blue-200 dark:border-blue-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-2">
                  Open Tasks
                </p>
                <p className="text-3xl font-bold text-blue-700 dark:text-blue-300 break-words">
                  {data?.tasks?.filter((t: any) => t.status === 'open').length || 0}
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                <ListTodo className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>
        <div className="card bg-gradient-to-br from-orange-50 to-orange-100 dark:!bg-card border-orange-200 dark:border-orange-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-orange-600 dark:text-orange-400 mb-2">
                  Due Today
                </p>
                <p className="text-3xl font-bold text-orange-700 dark:text-orange-300 break-words">
                  {data?.tasks?.filter((t: any) => 
                    t.due_date && new Date(t.due_date).toDateString() === new Date().toDateString()
                  ).length || 0}
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>
        <div className="card bg-gradient-to-br from-red-50 to-red-100 dark:!bg-card border-red-200 dark:border-red-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-red-600 dark:text-red-400 mb-2">
                  Overdue
                </p>
                <p className="text-3xl font-bold text-red-700 dark:text-red-300 break-words">
                  {data?.tasks?.filter((t: any) => 
                    t.due_date && isOverdue(t.due_date)
                  ).length || 0}
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>
        <div className="card bg-gradient-to-br from-green-50 to-green-100 dark:!bg-card border-green-200 dark:border-green-800">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-green-600 dark:text-green-400 mb-2">
                  Completed
                </p>
                <p className="text-3xl font-bold text-green-700 dark:text-green-300 break-words">
                  {data?.tasks?.filter((t: any) => t.status === 'done').length || 0}
                </p>
              </div>
              <div className="flex-shrink-0 w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-white" />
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
            placeholder="Search by task title or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-11 h-11 text-base"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="input min-w-[140px] h-11"
          >
            <option value="">All Status</option>
            <option value="open">📋 Open</option>
            <option value="done">✅ Completed</option>
          </select>
          <select
            value={due}
            onChange={(e) => setDue(e.target.value)}
            className="input min-w-[150px] h-11"
          >
            <option value="">All Due Dates</option>
            <option value="TODAY">📅 Due Today</option>
            <option value="OVERDUE">⚠️ Overdue</option>
            <option value="UPCOMING">🔜 Next 7 Days</option>
          </select>
          <button className="btn-outline h-11 px-4">
            <Filter className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Filter</span>
          </button>
        </div>
      </div>

      {/* Tasks List */}
      <div className="card">
        <div className="card-content p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center space-x-4">
                  <div className="w-6 h-6 bg-secondary-200 dark:bg-secondary-700 rounded"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-secondary-200 dark:bg-secondary-700 rounded w-3/4"></div>
                    <div className="h-3 bg-secondary-200 dark:bg-secondary-700 rounded w-1/2"></div>
                  </div>
                  <div className="h-4 bg-secondary-200 dark:bg-secondary-700 rounded w-16"></div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="p-6 text-center">
              <p className="text-red-500">Failed to load tasks</p>
            </div>
          ) : data?.tasks?.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-20 h-20 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckSquare className="w-10 h-10 text-primary-600 dark:text-primary-400" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">No tasks found</h3>
              <p className="text-secondary-600 dark:text-secondary-400 mb-6">
                {search || status || due ? 'Try adjusting your search or filters' : 'Get started by creating your first task'}
              </p>
              {!search && !status && !due && (
                <button 
                  className="btn-primary shadow-lg hover:shadow-xl transition-all duration-200" 
                  onClick={() => setIsAddModalOpen(true)}
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Create Your First Task
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {data?.tasks?.map((task: Task) => (
                <div key={task.id} className="p-4 hover:bg-secondary-50 dark:hover:bg-secondary-800/50">
                  <div className="flex items-start space-x-4">
                    <button
                      onClick={() => task.status === 'open' && handleCompleteTask(task.id)}
                      className={`mt-1 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                        task.status === 'done'
                          ? 'bg-green-500 border-green-500 text-white'
                          : 'border-secondary-300 hover:border-primary-500'
                      }`}
                    >
                      {task.status === 'done' && <CheckSquare className="w-3 h-3" />}
                    </button>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center flex-wrap gap-2 mb-2">
                        <h3 className={`font-medium ${
                          task.status === 'done' 
                            ? 'line-through text-secondary-500 dark:text-secondary-400'
                            : 'text-foreground'
                        }`}>
                          {task.title}
                        </h3>
                        <span className={`px-2 py-1 text-xs rounded-full ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                        {(() => {
                          const statusInfo = getTaskStatusLabel(task);
                          return (
                            <span className={`px-2 py-1 text-xs rounded-full font-medium ${statusInfo.bg} ${statusInfo.color}`}>
                              {statusInfo.label}
                            </span>
                          );
                        })()}
                      </div>
                      
                      {/* Progress Bar for In-Progress Tasks */}
                      {task.status === 'open' && task.due_date && (
                        <div className="mb-2">
                          <div className="flex items-center justify-between text-xs text-secondary-600 dark:text-secondary-400 mb-1">
                            <span>Progress</span>
                            <span>{getTaskProgress(task)}%</span>
                          </div>
                          <div className="w-full bg-secondary-200 dark:bg-secondary-700 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full transition-all duration-300 ${
                                getTaskProgress(task) >= 100 
                                  ? 'bg-red-500' 
                                  : getTaskProgress(task) > 70 
                                  ? 'bg-orange-500' 
                                  : getTaskProgress(task) > 30
                                  ? 'bg-yellow-500'
                                  : 'bg-blue-500'
                              }`}
                              style={{ width: `${Math.min(getTaskProgress(task), 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      )}
                      
                      {task.description && (
                        <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-2">
                          {task.description}
                        </p>
                      )}
                      
                      <div className="flex items-center space-x-4 text-xs text-secondary-500 dark:text-secondary-400">
                        {task.client_name && (
                          <div className="flex items-center space-x-1">
                            <User className="w-3 h-3" />
                            <span>{task.client_name}</span>
                          </div>
                        )}
                        {task.deal_title && (
                          <div className="flex items-center space-x-1">
                            <Building className="w-3 h-3" />
                            <span>{task.deal_title}</span>
                          </div>
                        )}
                        {task.due_date && (
                          <div className="flex items-center space-x-1">
                            <Calendar className="w-3 h-3" />
                            <span className={isOverdue(task.due_date) && task.status === 'open' ? 'text-red-500' : ''}>
                              Due {format(new Date(task.due_date), 'MMM d, yyyy')}
                            </span>
                          </div>
                        )}
                        {task.completed_at && (
                          <div className="flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>Completed {format(new Date(task.completed_at), 'MMM d')}</span>
                          </div>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-secondary-200 dark:border-secondary-700">
                        {task.status === 'open' ? (
                          <>
                            <button
                              onClick={() => openEditModal(task)}
                              className="text-xs px-3 py-1.5 bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/40 text-green-600 dark:text-green-400 rounded-md transition-colors flex items-center space-x-1"
                            >
                              <Edit className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            {task.due_date && (
                              <button
                                onClick={() => handleExtendDeadline(task)}
                                className="text-xs px-3 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-md transition-colors flex items-center space-x-1"
                              >
                                <Calendar className="w-3 h-3" />
                                <span>Extend Deadline</span>
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteTask(task.id, task.title)}
                              className="text-xs px-3 py-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 rounded-md transition-colors flex items-center space-x-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => {
                                setSelectedTask(task);
                                setIsReviewModalOpen(true);
                              }}
                              className="text-xs px-3 py-1.5 bg-purple-50 hover:bg-purple-100 dark:bg-purple-900/20 dark:hover:bg-purple-900/40 text-purple-600 dark:text-purple-400 rounded-md transition-colors flex items-center space-x-1"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Review</span>
                            </button>
                            <button
                              onClick={() => handleReopenTask(task.id)}
                              className="text-xs px-3 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-md transition-colors flex items-center space-x-1"
                            >
                              <Clock className="w-3 h-3" />
                              <span>Reopen</span>
                            </button>
                            <button
                              onClick={() => handleDeleteTask(task.id, task.title)}
                              className="text-xs px-3 py-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 rounded-md transition-colors flex items-center space-x-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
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
            {data.pagination.total} tasks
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

      {/* Add Task Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 flex items-center justify-center z-[9999] p-4">
          {/* Professional backdrop overlay */}
          <div 
            className="fixed inset-0 top-0 left-0 right-0 bottom-0 bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-md"
            onClick={() => setIsAddModalOpen(false)}
          ></div>
          
          {/* Modal content */}
          <div className="bg-white dark:bg-secondary-900 rounded-xl shadow-2xl max-w-lg w-full relative z-10 animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between p-6 border-b border-border bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-t-xl">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                  <CheckSquare className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-xl font-semibold text-foreground">Create New Task</h2>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 hover:bg-white/50 dark:hover:bg-secondary-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddTask} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Task Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="input"
                  placeholder="Follow up with client"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Description
                </label>
                <textarea
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="input"
                  rows={3}
                  placeholder="Additional details about the task..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Priority
                  </label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    className="input"
                  >
                    <option value="low">🟢 Low</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="high">🔴 High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={newTask.due_date}
                    onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })}
                    className="input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Related Client (Optional)
                </label>
                <select
                  value={newTask.client_id || ''}
                  onChange={(e) => setNewTask({ ...newTask, client_id: e.target.value ? parseInt(e.target.value) : undefined })}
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
                  value={newTask.deal_id}
                  onChange={(e) => setNewTask({ ...newTask, deal_id: e.target.value })}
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
                  disabled={createTaskMutation.isPending}
                  className="btn-primary px-6 shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {createTaskMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 mr-2" />
                      Create Task
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {isEditModalOpen && selectedTask && (
        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 flex items-center justify-center z-[9999] p-4">
          <div 
            className="fixed inset-0 top-0 left-0 right-0 bottom-0 bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-md"
            onClick={() => setIsEditModalOpen(false)}
          ></div>
          
          <div className="bg-white dark:bg-secondary-900 rounded-xl shadow-2xl max-w-lg w-full relative z-10 animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between p-6 border-b border-border bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-t-xl">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                  <Edit className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-xl font-semibold text-foreground">Edit Task</h2>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 hover:bg-white/50 dark:hover:bg-secondary-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEditTask} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Task Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editTask.title}
                  onChange={(e) => setEditTask({ ...editTask, title: e.target.value })}
                  className="input"
                  placeholder="Follow up with client"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Description
                </label>
                <textarea
                  value={editTask.description}
                  onChange={(e) => setEditTask({ ...editTask, description: e.target.value })}
                  className="input"
                  rows={3}
                  placeholder="Additional details about the task..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Priority
                  </label>
                  <select
                    value={editTask.priority}
                    onChange={(e) => setEditTask({ ...editTask, priority: e.target.value })}
                    className="input"
                  >
                    <option value="low">🟢 Low</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="high">🔴 High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={editTask.due_date}
                    onChange={(e) => setEditTask({ ...editTask, due_date: e.target.value })}
                    className="input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Related Client (Optional)
                </label>
                <select
                  value={editTask.client_id}
                  onChange={(e) => setEditTask({ ...editTask, client_id: e.target.value })}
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
                  value={editTask.deal_id}
                  onChange={(e) => setEditTask({ ...editTask, deal_id: e.target.value })}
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
                  disabled={updateTaskMutation.isPending}
                  className="btn-primary px-6 shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updateTaskMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      <Edit className="w-4 h-4 mr-2" />
                      Update Task
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Task Modal */}
      {isReviewModalOpen && selectedTask && (
        <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 flex items-center justify-center z-[9999] p-4">
          <div 
            className="fixed inset-0 top-0 left-0 right-0 bottom-0 bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-md"
            onClick={() => setIsReviewModalOpen(false)}
          ></div>
          
          <div className="bg-white dark:bg-secondary-900 rounded-xl shadow-2xl max-w-lg w-full relative z-10 animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between p-6 border-b border-border bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-t-xl">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                  <Eye className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-xl font-semibold text-foreground">Task Review</h2>
              </div>
              <button
                onClick={() => setIsReviewModalOpen(false)}
                className="p-2 hover:bg-white/50 dark:hover:bg-secondary-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{selectedTask.title}</h3>
                {selectedTask.description && (
                  <p className="text-sm text-secondary-600 dark:text-secondary-400 whitespace-pre-wrap">
                    {selectedTask.description}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
                <div>
                  <p className="text-xs text-secondary-500 dark:text-secondary-400 mb-1">Priority</p>
                  <span className={`inline-block px-3 py-1 text-xs rounded-full font-medium ${getPriorityColor(selectedTask.priority)}`}>
                    {selectedTask.priority}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-secondary-500 dark:text-secondary-400 mb-1">Status</p>
                  <span className="inline-block px-3 py-1 text-xs rounded-full font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                    ✅ Completed
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-border">
                {selectedTask.client_name && (
                  <div className="flex items-center space-x-2">
                    <User className="w-4 h-4 text-secondary-400" />
                    <span className="text-sm text-foreground">Client: {selectedTask.client_name}</span>
                  </div>
                )}
                {selectedTask.deal_title && (
                  <div className="flex items-center space-x-2">
                    <Building className="w-4 h-4 text-secondary-400" />
                    <span className="text-sm text-foreground">Deal: {selectedTask.deal_title}</span>
                  </div>
                )}
                {selectedTask.due_date && (
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-secondary-400" />
                    <span className="text-sm text-foreground">
                      Due: {format(new Date(selectedTask.due_date), 'MMM d, yyyy')}
                    </span>
                  </div>
                )}
                {selectedTask.completed_at && (
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span className="text-sm text-foreground">
                      Completed: {format(new Date(selectedTask.completed_at), 'MMM d, yyyy')}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end space-x-3 pt-6 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  className="btn-outline px-6"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsReviewModalOpen(false);
                    handleReopenTask(selectedTask.id);
                  }}
                  className="btn-primary px-6"
                >
                  <Clock className="w-4 h-4 mr-2" />
                  Reopen Task
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
