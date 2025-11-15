import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { logger } from '../config/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db = null;

export function getDatabase() {
  if (!db) {
    const dbPath = process.env.DB_FILE || './data/crm.sqlite';
    const dbDir = path.dirname(dbPath);
    
    // Ensure data directory exists
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    
    logger.info(`Database connected: ${dbPath}`);
  }
  return db;
}

export async function initializeDatabase() {
  const database = getDatabase();
  
  // Create tables
  const tables = [
    // Users table (single owner for MVP)
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT,
      avatar_url TEXT,
      timezone TEXT DEFAULT 'UTC',
      stripe_customer_id TEXT UNIQUE,
      stripe_subscription_id TEXT,
      subscription_status TEXT DEFAULT 'trialing',
      subscription_plan TEXT DEFAULT 'professional',
      trial_ends_at TEXT,
      subscription_ends_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`,
    
    // Clients table
    `CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      company TEXT,
      email TEXT,
      phone TEXT,
      website TEXT,
      address TEXT,
      source TEXT,
      tags TEXT,
      avatar_url TEXT,
      notes TEXT,
      status TEXT DEFAULT 'active',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
    
    // Pipeline stages table
    `CREATE TABLE IF NOT EXISTS pipeline_stages (
      key TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      order_index INTEGER NOT NULL,
      color TEXT DEFAULT '#3B82F6',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`,
    
    // Deals table
    `CREATE TABLE IF NOT EXISTS deals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      client_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      value_cents INTEGER DEFAULT 0,
      currency TEXT DEFAULT 'GBP',
      stage_key TEXT NOT NULL,
      probability INTEGER DEFAULT 0,
      expected_close_date TEXT,
      actual_close_date TEXT,
      status TEXT DEFAULT 'open',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
      FOREIGN KEY (stage_key) REFERENCES pipeline_stages(key)
    )`,
    
    // Activities table
    `CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      client_id INTEGER,
      deal_id INTEGER,
      type TEXT NOT NULL,
      summary TEXT,
      description TEXT,
      happened_at TEXT DEFAULT CURRENT_TIMESTAMP,
      duration_minutes INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL,
      FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE SET NULL
    )`,
    
    // Tasks table
    `CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      client_id INTEGER,
      deal_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      due_date TEXT,
      status TEXT DEFAULT 'open',
      priority TEXT DEFAULT 'medium',
      reminder_minutes_before INTEGER,
      completed_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL,
      FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE SET NULL
    )`,
    
    // Notes table
    `CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      client_id INTEGER,
      deal_id INTEGER,
      title TEXT,
      content TEXT NOT NULL,
      is_private BOOLEAN DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL,
      FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE SET NULL
    )`,
    
    // Proposals table
    `CREATE TABLE IF NOT EXISTS proposals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      deal_id INTEGER NOT NULL,
      client_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      value_cents INTEGER DEFAULT 0,
      currency TEXT DEFAULT 'GBP',
      status TEXT DEFAULT 'draft',
      valid_until TEXT,
      terms TEXT,
      deliverables TEXT,
      payment_terms TEXT,
      view_token TEXT UNIQUE,
      sent_at TEXT,
      viewed_at TEXT,
      accepted_at TEXT,
      rejected_at TEXT,
      rejection_reason TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE CASCADE,
      FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
    )`,
    
    // Files table
    `CREATE TABLE IF NOT EXISTS files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER,
      deal_id INTEGER,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL,
      FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE SET NULL
    )`,
    
    // Settings table
    `CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`
  ];
  
  // Execute table creation
  for (const table of tables) {
    database.exec(table);
  }
  
  // Insert default pipeline stages
  const defaultStages = [
    { key: 'lead', label: 'Lead', order_index: 1, color: '#EF4444' },
    { key: 'qualified', label: 'Qualified', order_index: 2, color: '#F97316' },
    { key: 'proposal', label: 'Proposal', order_index: 3, color: '#EAB308' },
    { key: 'negotiation', label: 'Negotiation', order_index: 4, color: '#3B82F6' },
    { key: 'won', label: 'Won', order_index: 5, color: '#10B981' },
    { key: 'lost', label: 'Lost', order_index: 6, color: '#6B7280' }
  ];
  
  for (const stage of defaultStages) {
    database.prepare(`
      INSERT OR IGNORE INTO pipeline_stages (key, label, order_index, color)
      VALUES (?, ?, ?, ?)
    `).run(stage.key, stage.label, stage.order_index, stage.color);
  }
  
  // Insert default settings
  const defaultSettings = [
    { key: 'company_name', value: 'My Company' },
    { key: 'currency', value: 'GBP' },
    { key: 'timezone', value: 'UTC' },
    { key: 'email_notifications', value: 'true' },
    { key: 'task_reminders', value: 'true' }
  ];
  
  for (const setting of defaultSettings) {
    database.prepare(`
      INSERT OR IGNORE INTO settings (key, value)
      VALUES (?, ?)
    `).run(setting.key, setting.value);
  }
  
  logger.info('Database schema initialized successfully');
}

export function closeDatabase() {
  if (db) {
    db.close();
    db = null;
    logger.info('Database connection closed');
  }
}
