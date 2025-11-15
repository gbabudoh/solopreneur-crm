import { useAuthStore } from '../store/auth';
import type {
  User,
  Client,
  Deal,
  Activity,
  Task,
  Note,
  Proposal,
  ClientsResponse,
  DealsResponse,
  ActivitiesResponse,
  TasksResponse,
  NotesResponse,
  ProposalsResponse,
  PipelineSummaryResponse,
  ClientStatsResponse,
  TaskStatsResponse,
  ActivityHeatmapResponse,
  AuthResponse,
  MessageResponse,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

class ApiClient {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = useAuthStore.getState().token;
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, config);

      if (!response.ok) {
        // Handle rate limiting specifically
        if (response.status === 429) {
          const retryAfter = response.headers.get('Retry-After');
          throw new Error(`Too many requests. Please wait a moment and try again.${retryAfter ? ` (Retry after ${retryAfter}s)` : ''}`);
        }
        
        const error = await response.json().catch(() => ({ error: 'Network error' }));
        throw new Error(error.error || `HTTP ${response.status}`);
      }

      return response.json();
    } catch (error) {
      if (error instanceof TypeError && error.message === 'Failed to fetch') {
        throw new Error('Cannot connect to server. Please make sure the backend is running on http://localhost:4000');
      }
      throw error;
    }
  }

  // Auth endpoints
  async login(email: string, password: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async register(email: string, password: string, name: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
  }

  async getCurrentUser(): Promise<{ user: User }> {
    return this.request<{ user: User }>('/auth/me');
  }

  // Client endpoints
  async getClients(params?: {
    search?: string;
    tag?: string;
    page?: number;
    limit?: number;
  }): Promise<ClientsResponse> {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.set('search', params.search);
    if (params?.tag) searchParams.set('tag', params.tag);
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());

    const query = searchParams.toString();
    return this.request<ClientsResponse>(`/clients${query ? `?${query}` : ''}`);
  }

  async getClient(id: number): Promise<Client> {
    return this.request<Client>(`/clients/${id}`);
  }

  async createClient(data: Partial<Client>): Promise<Client> {
    return this.request<Client>('/clients', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateClient(id: number, data: Partial<Client>): Promise<Client> {
    return this.request<Client>(`/clients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteClient(id: number): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/clients/${id}`, {
      method: 'DELETE',
    });
  }

  // Deal endpoints
  async getDeals(params?: {
    stage?: string;
    clientId?: number;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<DealsResponse> {
    const searchParams = new URLSearchParams();
    if (params?.stage) searchParams.set('stage', params.stage);
    if (params?.clientId) searchParams.set('clientId', params.clientId.toString());
    if (params?.search) searchParams.set('search', params.search);
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());

    const query = searchParams.toString();
    return this.request<DealsResponse>(`/deals${query ? `?${query}` : ''}`);
  }

  async getDeal(id: number): Promise<Deal> {
    return this.request<Deal>(`/deals/${id}`);
  }

  async createDeal(data: Partial<Deal>): Promise<Deal> {
    return this.request<Deal>('/deals', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateDeal(id: number, data: Partial<Deal>): Promise<Deal> {
    return this.request<Deal>(`/deals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async updateDealStage(id: number, stageKey: string): Promise<Deal> {
    return this.request<Deal>(`/deals/${id}/stage`, {
      method: 'PATCH',
      body: JSON.stringify({ stage_key: stageKey }),
    });
  }

  async deleteDeal(id: number): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/deals/${id}`, {
      method: 'DELETE',
    });
  }

  // Activity endpoints
  async getActivities(params?: {
    clientId?: number;
    dealId?: number;
    type?: string;
    page?: number;
    limit?: number;
  }): Promise<ActivitiesResponse> {
    const searchParams = new URLSearchParams();
    if (params?.clientId) searchParams.set('clientId', params.clientId.toString());
    if (params?.dealId) searchParams.set('dealId', params.dealId.toString());
    if (params?.type) searchParams.set('type', params.type);
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());

    const query = searchParams.toString();
    return this.request<ActivitiesResponse>(`/activities${query ? `?${query}` : ''}`);
  }

  async createActivity(data: Partial<Activity>): Promise<Activity> {
    return this.request<Activity>('/activities', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteActivity(id: number): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/activities/${id}`, {
      method: 'DELETE',
    });
  }

  // Task endpoints
  async getTasks(params?: {
    status?: string;
    due?: string;
    clientId?: number;
    dealId?: number;
    page?: number;
    limit?: number;
  }): Promise<TasksResponse> {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.set('status', params.status);
    if (params?.due) searchParams.set('due', params.due);
    if (params?.clientId) searchParams.set('clientId', params.clientId.toString());
    if (params?.dealId) searchParams.set('dealId', params.dealId.toString());
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());

    const query = searchParams.toString();
    return this.request<TasksResponse>(`/tasks${query ? `?${query}` : ''}`);
  }

  async createTask(data: Partial<Task>): Promise<Task> {
    return this.request<Task>('/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTask(id: number, data: Partial<Task>): Promise<Task> {
    return this.request<Task>(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async completeTask(id: number): Promise<Task> {
    return this.request<Task>(`/tasks/${id}/complete`, {
      method: 'PATCH',
    });
  }

  async deleteTask(id: number): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/tasks/${id}`, {
      method: 'DELETE',
    });
  }

  // Note endpoints
  async getNotes(params?: {
    clientId?: number;
    dealId?: number;
    page?: number;
    limit?: number;
  }): Promise<NotesResponse> {
    const searchParams = new URLSearchParams();
    if (params?.clientId) searchParams.set('clientId', params.clientId.toString());
    if (params?.dealId) searchParams.set('dealId', params.dealId.toString());
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());

    const query = searchParams.toString();
    return this.request<NotesResponse>(`/notes${query ? `?${query}` : ''}`);
  }

  async getNote(id: number): Promise<Note> {
    return this.request<Note>(`/notes/${id}`);
  }

  async createNote(data: Partial<Note>): Promise<Note> {
    return this.request<Note>('/notes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateNote(id: number, data: Partial<Note>): Promise<Note> {
    return this.request<Note>(`/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteNote(id: number): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/notes/${id}`, {
      method: 'DELETE',
    });
  }

  // Proposal endpoints
  async getProposals(params?: {
    status?: string;
    clientId?: number;
    dealId?: number;
    page?: number;
    limit?: number;
  }): Promise<ProposalsResponse> {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.set('status', params.status);
    if (params?.clientId) searchParams.set('clientId', params.clientId.toString());
    if (params?.dealId) searchParams.set('dealId', params.dealId.toString());
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());

    const query = searchParams.toString();
    return this.request<ProposalsResponse>(`/proposals${query ? `?${query}` : ''}`);
  }

  async getProposal(id: number): Promise<Proposal> {
    return this.request<Proposal>(`/proposals/${id}`);
  }

  async createProposal(data: Partial<Proposal>): Promise<Proposal> {
    return this.request<Proposal>('/proposals', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateProposal(id: number, data: Partial<Proposal>): Promise<Proposal> {
    return this.request<Proposal>(`/proposals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async sendProposal(id: number): Promise<Proposal> {
    return this.request<Proposal>(`/proposals/${id}/send`, {
      method: 'PATCH',
    });
  }

  async markProposalViewed(id: number): Promise<Proposal> {
    return this.request<Proposal>(`/proposals/${id}/viewed`, {
      method: 'PATCH',
    });
  }

  async acceptProposal(id: number): Promise<Proposal> {
    return this.request<Proposal>(`/proposals/${id}/accept`, {
      method: 'PATCH',
    });
  }

  async rejectProposal(id: number, reason?: string): Promise<Proposal> {
    return this.request<Proposal>(`/proposals/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ rejection_reason: reason }),
    });
  }

  async deleteProposal(id: number): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/proposals/${id}`, {
      method: 'DELETE',
    });
  }

  // Report endpoints
  async getPipelineSummary(): Promise<PipelineSummaryResponse> {
    return this.request<PipelineSummaryResponse>('/reports/pipeline-summary');
  }

  async getActivityHeatmap(params?: { from?: string; to?: string }): Promise<ActivityHeatmapResponse> {
    const searchParams = new URLSearchParams();
    if (params?.from) searchParams.set('from', params.from);
    if (params?.to) searchParams.set('to', params.to);

    const query = searchParams.toString();
    return this.request<ActivityHeatmapResponse>(`/reports/activity-heatmap${query ? `?${query}` : ''}`);
  }

  async getClientStats(): Promise<ClientStatsResponse> {
    return this.request<ClientStatsResponse>('/reports/client-stats');
  }

  async getTaskStats(): Promise<TaskStatsResponse> {
    return this.request<TaskStatsResponse>('/reports/task-stats');
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
