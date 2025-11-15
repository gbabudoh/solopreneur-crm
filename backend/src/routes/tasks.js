import express from 'express';
import { body, validationResult, query } from 'express-validator';
import { getDatabase } from '../db/init.js';
import { logger } from '../config/logger.js';

const router = express.Router();

// Get tasks with filters
router.get('/', [
  query('status').optional().isIn(['open', 'done']),
  query('due').optional().isIn(['TODAY', 'OVERDUE', 'UPCOMING']),
  query('clientId').optional().isInt(),
  query('dealId').optional().isInt(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { status, due, clientId, dealId, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const db = getDatabase();
    const userId = req.user.id;

    let whereClause = 'WHERE t.user_id = ?';
    const params = [userId];

    if (status) {
      whereClause += ' AND t.status = ?';
      params.push(status);
    }

    if (due) {
      const today = new Date().toISOString().split('T')[0];
      if (due === 'TODAY') {
        whereClause += ' AND t.due_date = ?';
        params.push(today);
      } else if (due === 'OVERDUE') {
        whereClause += ' AND t.due_date < ? AND t.status = ?';
        params.push(today, 'open');
      } else if (due === 'UPCOMING') {
        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);
        whereClause += ' AND t.due_date BETWEEN ? AND ? AND t.status = ?';
        params.push(today, nextWeek.toISOString().split('T')[0], 'open');
      }
    }

    if (clientId) {
      whereClause += ' AND t.client_id = ?';
      params.push(clientId);
    }

    if (dealId) {
      whereClause += ' AND t.deal_id = ?';
      params.push(dealId);
    }

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM tasks t ${whereClause}`;
    const totalResult = db.prepare(countQuery).get(...params);
    const total = totalResult.total;

    // Get tasks with client and deal info
    const tasksQuery = `
      SELECT 
        t.*,
        c.name as client_name,
        c.company as client_company,
        d.title as deal_title
      FROM tasks t
      LEFT JOIN clients c ON t.client_id = c.id AND c.user_id = t.user_id
      LEFT JOIN deals d ON t.deal_id = d.id AND d.user_id = t.user_id
      ${whereClause}
      ORDER BY 
        CASE WHEN t.due_date IS NULL THEN 1 ELSE 0 END,
        t.due_date ASC,
        t.created_at DESC
      LIMIT ? OFFSET ?
    `;
    
    const tasks = db.prepare(tasksQuery).all(...params, limit, offset);

    res.json({
      tasks,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Get tasks error:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// Create task
router.post('/', [
  body('title').trim().isLength({ min: 1 }),
  body('description').optional().trim(),
  body('due_date').optional().isISO8601(),
  body('priority').optional().isIn(['low', 'medium', 'high']),
  body('client_id').optional().isInt(),
  body('deal_id').optional().isInt(),
  body('reminder_minutes_before').optional().isInt({ min: 0 })
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      title, description, due_date, priority = 'medium', client_id, deal_id, reminder_minutes_before
    } = req.body;

    const db = getDatabase();
    const userId = req.user.id;

    // Verify client exists and belongs to user if provided
    if (client_id) {
      const client = db.prepare('SELECT name FROM clients WHERE id = ? AND user_id = ?').get(client_id, userId);
      if (!client) {
        return res.status(400).json({ error: 'Client not found' });
      }
    }

    // Verify deal exists and belongs to user if provided
    if (deal_id) {
      const deal = db.prepare('SELECT title FROM deals WHERE id = ? AND user_id = ?').get(deal_id, userId);
      if (!deal) {
        return res.status(400).json({ error: 'Deal not found' });
      }
    }

    const result = db.prepare(`
      INSERT INTO tasks (user_id, title, description, due_date, priority, client_id, deal_id, reminder_minutes_before)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(userId, title, description, due_date, priority, client_id, deal_id, reminder_minutes_before);

    const task = db.prepare(`
      SELECT 
        t.*,
        c.name as client_name,
        c.company as client_company,
        d.title as deal_title
      FROM tasks t
      LEFT JOIN clients c ON t.client_id = c.id
      LEFT JOIN deals d ON t.deal_id = d.id
      WHERE t.id = ?
    `).get(result.lastInsertRowid);

    logger.info(`Task created: ${title} (ID: ${result.lastInsertRowid})`);

    res.status(201).json(task);
  } catch (error) {
    logger.error('Create task error:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// Complete task
router.patch('/:id/complete', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    const userId = req.user.id;

    const task = db.prepare('SELECT title FROM tasks WHERE id = ? AND user_id = ?').get(id, userId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    db.prepare(`
      UPDATE tasks 
      SET status = 'done', completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ? AND user_id = ?
    `).run(id, userId);

    const updatedTask = db.prepare(`
      SELECT 
        t.*,
        c.name as client_name,
        c.company as client_company,
        d.title as deal_title
      FROM tasks t
      LEFT JOIN clients c ON t.client_id = c.id
      LEFT JOIN deals d ON t.deal_id = d.id
      WHERE t.id = ?
    `).get(id);

    logger.info(`Task completed: ${task.title} (ID: ${id})`);

    res.json(updatedTask);
  } catch (error) {
    logger.error('Complete task error:', error);
    res.status(500).json({ error: 'Failed to complete task' });
  }
});

// Update task
router.put('/:id', [
  body('title').optional().trim().isLength({ min: 1 }),
  body('description').optional().trim(),
  body('due_date').optional().isISO8601(),
  body('priority').optional().isIn(['low', 'medium', 'high']),
  body('status').optional().isIn(['open', 'done']),
  body('reminder_minutes_before').optional().isInt({ min: 0 })
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const updates = req.body;
    const db = getDatabase();

    const userId = req.user.id;
    
    // Check if task exists and belongs to user
    const existingTask = db.prepare('SELECT id FROM tasks WHERE id = ? AND user_id = ?').get(id, userId);
    if (!existingTask) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Build update query dynamically
    const updateFields = [];
    const values = [];

    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        updateFields.push(`${key} = ?`);
        values.push(updates[key]);
      }
    });

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    // Set completed_at if status is being changed to 'done'
    if (updates.status === 'done') {
      updateFields.push('completed_at = CURRENT_TIMESTAMP');
    } else if (updates.status === 'open') {
      updateFields.push('completed_at = NULL');
    }

    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id, userId);

    const updateQuery = `UPDATE tasks SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`;
    db.prepare(updateQuery).run(...values);

    const updatedTask = db.prepare(`
      SELECT 
        t.*,
        c.name as client_name,
        c.company as client_company,
        d.title as deal_title
      FROM tasks t
      LEFT JOIN clients c ON t.client_id = c.id
      LEFT JOIN deals d ON t.deal_id = d.id
      WHERE t.id = ?
    `).get(id);

    logger.info(`Task updated: ${updatedTask.title} (ID: ${id})`);

    res.json(updatedTask);
  } catch (error) {
    logger.error('Update task error:', error);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// Delete task
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    const userId = req.user.id;

    const task = db.prepare('SELECT title FROM tasks WHERE id = ? AND user_id = ?').get(id, userId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').run(id, userId);

    logger.info(`Task deleted: ${task.title} (ID: ${id})`);

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    logger.error('Delete task error:', error);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

export default router;
