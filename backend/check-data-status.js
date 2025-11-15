#!/usr/bin/env node

/**
 * Check Database Status
 * Shows which data has user_id and which doesn't
 */

import { getDatabase } from './src/db/init.js';

console.log('\n📊 Database Status Check\n');
console.log('='.repeat(60));

const db = getDatabase();

// Get all users
const users = db.prepare('SELECT id, email, name, created_at FROM users ORDER BY id ASC').all();

console.log(`\n👥 Users in database: ${users.length}\n`);
users.forEach(user => {
  console.log(`   ${user.id}. ${user.name || 'No name'} (${user.email})`);
  console.log(`      Created: ${user.created_at}`);
});

console.log('\n' + '='.repeat(60));
console.log('\n📋 Data Status:\n');

const tables = ['clients', 'deals', 'tasks', 'notes', 'activities', 'proposals'];

tables.forEach(table => {
  const total = db.prepare(`SELECT COUNT(*) as count FROM ${table}`).get().count;
  const withUser = db.prepare(`SELECT COUNT(*) as count FROM ${table} WHERE user_id IS NOT NULL`).get().count;
  const withoutUser = total - withUser;
  
  console.log(`   ${table.padEnd(15)} Total: ${total.toString().padStart(3)}  |  With user_id: ${withUser.toString().padStart(3)}  |  Missing: ${withoutUser.toString().padStart(3)} ${withoutUser > 0 ? '⚠️' : '✅'}`);
});

console.log('\n' + '='.repeat(60));

// Check if there's orphaned data
const orphanedData = tables.some(table => {
  const count = db.prepare(`SELECT COUNT(*) as count FROM ${table} WHERE user_id IS NULL`).get().count;
  return count > 0;
});

if (orphanedData) {
  console.log('\n⚠️  WARNING: Some data is missing user_id!');
  console.log('   This means users can see each other\'s data.');
  console.log('\n   FIX: Run the migration script:');
  console.log('   $ node migrate-data.js\n');
} else {
  console.log('\n✅ All data has user_id assigned!');
  console.log('   User isolation is working correctly.\n');
}

// Show data per user
if (users.length > 0) {
  console.log('='.repeat(60));
  console.log('\n📊 Data per user:\n');
  
  users.forEach(user => {
    console.log(`   ${user.name || user.email} (ID: ${user.id}):`);
    tables.forEach(table => {
      const count = db.prepare(`SELECT COUNT(*) as count FROM ${table} WHERE user_id = ?`).get(user.id).count;
      if (count > 0) {
        console.log(`      - ${table}: ${count}`);
      }
    });
    console.log('');
  });
}

console.log('='.repeat(60) + '\n');
