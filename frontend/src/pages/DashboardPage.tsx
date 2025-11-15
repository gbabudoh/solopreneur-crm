import { useQuery } from '@tanstack/react-query';
import { 
  Users, 
  Briefcase, 
  CheckSquare, 
  TrendingUp, 
  DollarSign,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../lib/api';
import { format } from 'date-fns';
import type { PipelineStage, Task } from '../types';

export function DashboardPage() {
  const { data: pipelineData, isLoading: pipelineLoading } = useQuery({
    queryKey: ['pipeline-summary'],
    queryFn: () => apiClient.getPipelineSummary(),
  });

  const { data: taskStats, isLoading: taskLoading } = useQuery({
    queryKey: ['task-stats'],
    queryFn: () => apiClient.getTaskStats(),
  });

  const { data: clientStats, isLoading: clientLoading } = useQuery({
    queryKey: ['client-stats'],
    queryFn: () => apiClient.getClientStats(),
  });

  const { data: todayTasks, isLoading: tasksLoading } = useQuery({
    queryKey: ['tasks', 'today'],
    queryFn: () => apiClient.getTasks({ due: 'TODAY', limit: 5 }),
  });

  const { data: overdueTasks } = useQuery({
    queryKey: ['tasks', 'overdue'],
    queryFn: () => apiClient.getTasks({ due: 'OVERDUE', limit: 5 }),
  });

  const { data: proposalsData } = useQuery({
    queryKey: ['proposals', 'all'],
    queryFn: () => apiClient.getProposals({ limit: 100 }),
  });

  const isLoading = pipelineLoading || taskLoading || clientLoading;

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
    }).format(cents / 100);
  };

  const getTotalPipelineValue = () => {
    if (!pipelineData?.pipeline) return 0;
    return pipelineData.pipeline.reduce((total: number, stage: PipelineStage) => total + (stage.total_value_cents || 0), 0);
  };

  const getWonValue = () => {
    if (!pipelineData?.pipeline) return 0;
    const wonStage = pipelineData.pipeline.find((stage: PipelineStage) => stage.key === 'won');
    return wonStage?.total_value_cents || 0;
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-secondary-600 dark:text-secondary-400">
          Welcome back! Here's what's happening with your business.
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <div className="card bg-card border-primary-200 dark:border-secondary-700">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-primary-600 dark:text-secondary-400 mb-2">
                  Total Pipeline
                </p>
                <p className="text-2xl font-bold text-foreground break-words">
                  {isLoading ? '...' : formatCurrency(getTotalPipelineValue())}
                </p>
              </div>
              <div className="flex-shrink-0 p-3 bg-primary-100 dark:bg-secondary-700 rounded-lg">
                <TrendingUp className="w-6 h-6 text-primary-600 dark:text-primary-400" />
              </div>
            </div>
          </div>
        </div>

        <div className="card bg-card border-green-200 dark:border-secondary-700">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-green-600 dark:text-secondary-400 mb-2">
                  Won This Month
                </p>
                <p className="text-2xl font-bold text-foreground break-words">
                  {isLoading ? '...' : formatCurrency(getWonValue())}
                </p>
              </div>
              <div className="flex-shrink-0 p-3 bg-green-100 dark:bg-secondary-700 rounded-lg">
                <DollarSign className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>
        </div>

        <div className="card bg-card border-blue-200 dark:border-secondary-700">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-blue-600 dark:text-secondary-400 mb-2">
                  Active Clients
                </p>
                <p className="text-2xl font-bold text-foreground break-words">
                  {clientLoading ? '...' : clientStats?.total?.count || 0}
                </p>
              </div>
              <div className="flex-shrink-0 p-3 bg-blue-100 dark:bg-secondary-700 rounded-lg">
                <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>
        </div>

        <div className="card bg-card border-purple-200 dark:border-secondary-700">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-purple-600 dark:text-secondary-400 mb-2">
                  Proposals
                </p>
                <p className="text-2xl font-bold text-foreground break-words">
                  {proposalsData?.proposals?.length || 0}
                </p>
              </div>
              <div className="flex-shrink-0 p-3 bg-purple-100 dark:bg-secondary-700 rounded-lg">
                <Briefcase className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </div>
        </div>

        <div className="card bg-card border-orange-200 dark:border-secondary-700">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-orange-600 dark:text-secondary-400 mb-2">
                  Open Tasks
                </p>
                <p className="text-2xl font-bold text-foreground break-words">
                  {taskLoading ? '...' : taskStats?.counts?.find((c: any) => c.status === 'open')?.count || 0}
                </p>
              </div>
              <div className="flex-shrink-0 p-3 bg-orange-100 dark:bg-secondary-700 rounded-lg">
                <CheckSquare className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pipeline Overview */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Sales Pipeline</h3>
            <p className="card-description">Deals by stage</p>
          </div>
          <div className="card-content">
            {pipelineLoading ? (
              <div className="space-y-3">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-4 bg-secondary-200 dark:bg-secondary-700 rounded w-3/4 mb-2"></div>
                    <div className="h-2 bg-secondary-200 dark:bg-secondary-700 rounded w-1/2"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {pipelineData?.pipeline?.map((stage: PipelineStage) => (
                  <div key={stage.key} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: stage.color }}
                      ></div>
                      <span className="font-medium text-foreground">{stage.label}</span>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-foreground">{stage.deal_count}</p>
                      <p className="text-sm text-secondary-600 dark:text-secondary-400">
                        {formatCurrency(stage.total_value_cents || 0)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Today's Tasks */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Today's Tasks</h3>
            <p className="card-description">Tasks due today</p>
          </div>
          <div className="card-content">
            {tasksLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-4 bg-secondary-200 dark:bg-secondary-700 rounded w-full mb-2"></div>
                    <div className="h-3 bg-secondary-200 dark:bg-secondary-700 rounded w-2/3"></div>
                  </div>
                ))}
              </div>
            ) : todayTasks?.tasks && todayTasks.tasks.length > 0 ? (
              <div className="space-y-3">
                {todayTasks.tasks.map((task: Task) => (
                  <div key={task.id} className="flex items-center space-x-3 p-3 bg-secondary-50 dark:bg-secondary-700 rounded-lg">
                    <CheckSquare className="w-4 h-4 text-primary-500" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {task.title}
                      </p>
                      {task.client_name && (
                        <p className="text-xs text-secondary-600 dark:text-secondary-400">
                          {task.client_name}
                        </p>
                      )}
                    </div>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      task.priority === 'high' 
                        ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                        : task.priority === 'medium'
                        ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                        : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                    }`}>
                      {task.priority}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <Calendar className="w-12 h-12 text-secondary-400 mx-auto mb-3" />
                <p className="text-secondary-600 dark:text-secondary-400">No tasks due today</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Overdue Tasks Alert */}
      {overdueTasks?.tasks && overdueTasks.tasks.length > 0 && (
        <div className="card border-red-200 dark:border-red-800">
          <div className="card-content">
            <div className="flex items-center space-x-3">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <div>
                <h4 className="font-semibold text-red-800 dark:text-red-200">
                  Overdue Tasks ({overdueTasks?.tasks?.length || 0})
                </h4>
                <p className="text-sm text-red-600 dark:text-red-400">
                  You have {overdueTasks?.tasks?.length || 0} overdue task{(overdueTasks?.tasks?.length || 0) > 1 ? 's' : ''} that need attention.
                </p>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              {overdueTasks?.tasks?.slice(0, 3).map((task: Task) => (
                <div key={task.id} className="flex items-center justify-between p-2 bg-red-50 dark:bg-secondary-700 rounded">
                  <span className="text-sm text-red-800 dark:text-red-200">{task.title}</span>
                  <span className="text-xs text-red-600 dark:text-red-400">
                    Due {task.due_date ? format(new Date(task.due_date), 'MMM d') : 'No date'}
                  </span>
                </div>
              ))}
              {(overdueTasks?.tasks?.length || 0) > 3 && (
                <p className="text-xs text-red-600 dark:text-red-400">
                  +{(overdueTasks?.tasks?.length || 0) - 3} more overdue tasks
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Quick Actions</h3>
          <p className="card-description">Common tasks and shortcuts</p>
        </div>
        <div className="card-content">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link to="/clients" className="btn-outline p-4 text-center hover:bg-primary-50 dark:hover:bg-secondary-700 dark:bg-card no-underline">
              <Users className="w-6 h-6 text-primary-500 mx-auto mb-2" />
              <span className="text-sm font-medium">Add Client</span>
            </Link>
            <Link to="/deals" className="btn-outline p-4 text-center hover:bg-primary-50 dark:hover:bg-secondary-700 dark:bg-card no-underline">
              <Briefcase className="w-6 h-6 text-primary-500 mx-auto mb-2" />
              <span className="text-sm font-medium">New Deal</span>
            </Link>
            <Link to="/tasks" className="btn-outline p-4 text-center hover:bg-primary-50 dark:hover:bg-secondary-700 dark:bg-card no-underline">
              <CheckSquare className="w-6 h-6 text-primary-500 mx-auto mb-2" />
              <span className="text-sm font-medium">Add Task</span>
            </Link>
            <Link to="/proposals" className="btn-outline p-4 text-center hover:bg-primary-50 dark:hover:bg-secondary-700 dark:bg-card no-underline">
              <Calendar className="w-6 h-6 text-primary-500 mx-auto mb-2" />
              <span className="text-sm font-medium">New Proposal</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
