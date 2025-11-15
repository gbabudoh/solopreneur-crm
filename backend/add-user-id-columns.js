#!/usr/bin/env node

/**
 * Add user_id columns to existing database tables
 * This fixes the "no such column: user_id" error
 */

import { getDatabase } from './src/db/init.js';
import { logger } from './src/config/logger.js';

console.log('\n🔧 Adding user_id columns to database tables...\n');

const db = getDatabase();

const tables = [
  'clients',
  'deals', 
  'tasks',
  'notes',
  'activities',
  'proposals'
];

try {
  for (const table of tables) {
    try {
      // Check if column exists
      const tableInfo = db.prepare(`PRAGMA table_info(${table})`).all();
      const hasUserId = tableInfo.some(col => col.name === 'user_id');
      
      if (hasUserId) {
        console.log(`✅ ${table.padEnd(15)} - user_id column already exists`);
      } else {
        // Add the column
        db.prepare(`ALTER TABLE ${table} ADD COLUMN user_id INTEGER`).run();
        console.log(`✅ ${table.padEnd(15)} - user_id column ADDED`);
      }
    } catch (error) {
      if (error.message.includes('duplicate column name')) {
        console.log(`✅ ${table.padEnd(15)} - user_id column already exists`);
      } else {
        throw error;
      }
    }
  }
  
  console.log('\n✅ All columns added successfully!\n');
  console.log('⚠️  IMPORTANT: Now run the data migration:');
  console.log('   node migrate-data.js --user=1\n');
  
} catch (error) {
  console.error('\n❌ Error:', error.message);
  process.exit(1);
}

process.exit(0);
