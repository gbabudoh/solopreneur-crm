// User types
export interface User {
  id: number;
  email: string;
  name: string;
  avatar_url?: string;
}

// Client types
export interface Client {
  id: number;
  name: string;
  company?: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  source?: string;
  tags?: string;
  avatar_url?: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
  deal_count?: number;
  total_value_cents?: number;
  deals?: Deal[];
  activities?: Activity[];
  tasks?: Task[];
  notes?: Note[];
}

// Deal types
export interface Deal {
  id: number;
  client_id: number;
  title: string;
  description?: string;
  value_cents: number;
  currency: string;
  stage_key: string;
  probability: number;
  expected_close_date?: string;
  actual_close_date?: string;
  status: 'open' | 'won' | 'lost';
  created_at: string;
  updated_at: string;
  client_name?: string;
  client_company?: string;
  client_email?: string;
  client_phone?: string;
  stage_label?: string;
  stage_color?: string;
  stage_order?: number;
  activities?: Activity[];
  tasks?: Task[];
  notes?: Note[];
}

// Activity types
export interface Activity {
  id: number;
  client_id?: number;
  deal_id?: number;
  type: 'call' | 'email' | 'meeting' | 'note' | 'task';
  summary: string;
  description?: string;
  happened_at: string;
  duration_minutes?: number;
  created_at: string;
  client_name?: string;
  client_company?: string;
  deal_title?: string;
}

// Task types
export interface Task {
  id: number;
  client_id?: number;
  deal_id?: number;
  title: string;
  description?: string;
  due_date?: string;
  status: 'open' | 'done';
  priority: 'low' | 'medium' | 'high';
  reminder_minutes_before?: number;
  completed_at?: string;
  created_at: string;
  updated_at: string;
  client_name?: string;
  client_company?: string;
  deal_title?: string;
}

// Note types
export interface Note {
  id: number;
  client_id?: number;
  deal_id?: number;
  title?: string;
  content: string;
  is_private: boolean;
  created_at: string;
  updated_at: string;
  client_name?: string;
  client_company?: string;
  deal_title?: string;
}

// Proposal types
export interface Proposal {
  id: number;
  deal_id: number;
  client_id: number;
  title: string;
  description?: string;
  value_cents: number;
  currency: string;
  status: 'draft' | 'sent' | 'viewed' | 'accepted' | 'rejected';
  valid_until?: string;
  terms?: string;
  deliverables?: string;
  payment_terms?: string;
  sent_at?: string;
  viewed_at?: string;
  accepted_at?: string;
  rejected_at?: string;
  rejection_reason?: string;
  created_at: string;
  updated_at: string;
  client_name?: string;
  client_company?: string;
  client_email?: string;
  client_phone?: string;
  deal_title?: string;
  deal_value_cents?: number;
}

// Pipeline stage types
export interface PipelineStage {
  key: string;
  label: string;
  order_index: number;
  color: string;
  deal_count: number;
  total_value_cents: number;
  avg_probability: number;
}

// API Response types
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface ClientsResponse {
  clients: Client[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface DealsResponse {
  deals: Deal[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface ActivitiesResponse {
  activities: Activity[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface TasksResponse {
  tasks: Task[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface NotesResponse {
  notes: Note[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface ProposalsResponse {
  proposals: Proposal[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface PipelineSummaryResponse {
  pipeline: PipelineStage[];
  totals: {
    total_value_cents: number;
    total_deals: number;
  };
  monthly: Array<{
    status: string;
    count: number;
    value_cents: number;
  }>;
}

export interface ClientStatsResponse {
  total: {
    count: number;
  };
  bySource: Array<{
    source: string;
    count: number;
  }>;
  topClients: Array<{
    name: string;
    company: string;
    deal_count: number;
    total_value_cents: number;
  }>;
}

export interface TaskStatsResponse {
  counts: Array<{
    status: string;
    count: number;
  }>;
  overdue: {
    count: number;
  };
  today: {
    count: number;
  };
  byPriority: Array<{
    priority: string;
    count: number;
  }>;
}

export interface ActivityHeatmapResponse {
  activities: Array<{
    date: string;
    type: string;
    count: number;
  }>;
}

// Auth response types
export interface AuthResponse {
  user: User;
  token: string;
  message?: string;
}

export interface MessageResponse {
  message: string;
}
