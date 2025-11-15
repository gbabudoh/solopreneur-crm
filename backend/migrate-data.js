#!/usr/bin/env node

/**
 * Data Migration Script
 * 
 * This script fixes the user isolation issue by assigning user_id to existing data.
 * 
 * Usage:
 *   node migrate-data.js              - Auto-assign if single user
 *   node migrate-data.js --user=1     - Assign to specific user ID
 */

import { migrateExistingData, assignOrphanedDataToUser } from './src/db/migrate-user-data.js';
import { getDatabase } from './src/db/init.js';

const args = process.argv.slice(2);
const userIdArg = args.find(arg => arg.startsWith('--user='));

if (userIdArg) {
  const userId = parseInt(userIdArg.split('=')[1]);
  if (isNaN(userId)) {
    console.error('❌ Invalid user ID. Usage: node migrate-data.js --user=1');
    process.exit(1);
  }
  
  console.log(`\n🔧 Assigning orphaned data to user ID: ${userId}\n`);
  assignOrphanedDataToUser(userId);
} else {
  console.log('\n🔧 Running automatic data migration...\n');
  migrateExistingData();
}

console.log('\n✅ Done!\n');
process.exit(0);
