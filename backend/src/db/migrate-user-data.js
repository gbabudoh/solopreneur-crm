import { getDatabase } from './init.js';
import { logger } from '../config/logger.js';

/**
 * Migration script to assign user_id to existing data
 * Run this ONCE to fix existing data that was created before user isolation
 */
export function migrateExistingData() {
  const db = getDatabase();
  
  try {
    // Get all users
    const users = db.prepare('SELECT id, email, name FROM users ORDER BY id ASC').all();
    
    if (users.length === 0) {
      logger.warn('No users found in database. Migration skipped.');
      return;
    }
    
    logger.info(`Found ${users.length} user(s) in database`);
    
    // For each user, check if they have data without user_id
    for (const user of users) {
      logger.info(`Checking data for user: ${user.name || user.email} (ID: ${user.id})`);
      
      // Check and fix clients
      const clientsWithoutUser = db.prepare('SELECT COUNT(*) as count FROM clients WHERE user_id IS NULL').get();
      if (clientsWithoutUser.count > 0) {
        logger.info(`  Found ${clientsWithoutUser.count} clients without user_id`);
      }
      
      // Check and fix deals
      const dealsWithoutUser = db.prepare('SELECT COUNT(*) as count FROM deals WHERE user_id IS NULL').get();
      if (dealsWithoutUser.count > 0) {
        logger.info(`  Found ${dealsWithoutUser.count} deals without user_id`);
      }
      
      // Check and fix tasks
      const tasksWithoutUser = db.prepare('SELECT COUNT(*) as count FROM tasks WHERE user_id IS NULL').get();
      if (tasksWithoutUser.count > 0) {
        logger.info(`  Found ${tasksWithoutUser.count} tasks without user_id`);
      }
      
      // Check and fix notes
      const notesWithoutUser = db.prepare('SELECT COUNT(*) as count FROM notes WHERE user_id IS NULL').get();
      if (notesWithoutUser.count > 0) {
        logger.info(`  Found ${notesWithoutUser.count} notes without user_id`);
      }
      
      // Check and fix activities
      const activitiesWithoutUser = db.prepare('SELECT COUNT(*) as count FROM activities WHERE user_id IS NULL').get();
      if (activitiesWithoutUser.count > 0) {
        logger.info(`  Found ${activitiesWithoutUser.count} activities without user_id`);
      }
      
      // Check and fix proposals
      const proposalsWithoutUser = db.prepare('SELECT COUNT(*) as count FROM proposals WHERE user_id IS NULL').get();
      if (proposalsWithoutUser.count > 0) {
        logger.info(`  Found ${proposalsWithoutUser.count} proposals without user_id`);
      }
    }
    
    // If there's only one user, assign all orphaned data to them
    if (users.length === 1) {
      const userId = users[0].id;
      logger.info(`\nAssigning all orphaned data to user: ${users[0].name || users[0].email} (ID: ${userId})`);
      
      const updates = [
        { table: 'clients', count: db.prepare('UPDATE clients SET user_id = ? WHERE user_id IS NULL').run(userId).changes },
        { table: 'deals', count: db.prepare('UPDATE deals SET user_id = ? WHERE user_id IS NULL').run(userId).changes },
        { table: 'tasks', count: db.prepare('UPDATE tasks SET user_id = ? WHERE user_id IS NULL').run(userId).changes },
        { table: 'notes', count: db.prepare('UPDATE notes SET user_id = ? WHERE user_id IS NULL').run(userId).changes },
        { table: 'activities', count: db.prepare('UPDATE activities SET user_id = ? WHERE user_id IS NULL').run(userId).changes },
        { table: 'proposals', count: db.prepare('UPDATE proposals SET user_id = ? WHERE user_id IS NULL').run(userId).changes }
      ];
      
      updates.forEach(({ table, count }) => {
        if (count > 0) {
          logger.info(`  ✅ Updated ${count} records in ${table}`);
        }
      });
      
      logger.info('\n✅ Migration completed successfully!');
    } else {
      logger.warn('\n⚠️  Multiple users found. Manual data assignment required.');
      logger.warn('Please specify which user should own the orphaned data.');
      logger.warn('Users:');
      users.forEach(u => logger.warn(`  - ID ${u.id}: ${u.name || u.email}`));
    }
    
  } catch (error) {
    logger.error('Migration failed:', error);
    throw error;
  }
}

/**
 * Assign orphaned data to a specific user
 */
export function assignOrphanedDataToUser(userId) {
  const db = getDatabase();
  
  try {
    // Verify user exists
    const user = db.prepare('SELECT id, email, name FROM users WHERE id = ?').get(userId);
    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }
    
    logger.info(`Assigning orphaned data to user: ${user.name || user.email} (ID: ${userId})`);
    
    const updates = [
      { table: 'clients', count: db.prepare('UPDATE clients SET user_id = ? WHERE user_id IS NULL').run(userId).changes },
      { table: 'deals', count: db.prepare('UPDATE deals SET user_id = ? WHERE user_id IS NULL').run(userId).changes },
      { table: 'tasks', count: db.prepare('UPDATE tasks SET user_id = ? WHERE user_id IS NULL').run(userId).changes },
      { table: 'notes', count: db.prepare('UPDATE notes SET user_id = ? WHERE user_id IS NULL').run(userId).changes },
      { table: 'activities', count: db.prepare('UPDATE activities SET user_id = ? WHERE user_id IS NULL').run(userId).changes },
      { table: 'proposals', count: db.prepare('UPDATE proposals SET user_id = ? WHERE user_id IS NULL').run(userId).changes }
    ];
    
    updates.forEach(({ table, count }) => {
      if (count > 0) {
        logger.info(`  ✅ Updated ${count} records in ${table}`);
      }
    });
    
    logger.info('✅ Data assignment completed!');
    
  } catch (error) {
    logger.error('Data assignment failed:', error);
    throw error;
  }
}

// If run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  migrateExistingData();
}
