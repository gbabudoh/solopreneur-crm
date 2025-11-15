import express from 'express';
import { body, validationResult, query } from 'express-validator';
import { getDatabase } from '../db/init.js';
import { logger } from '../config/logger.js';

const router = express.Router();

// Get activities with filters
router.get('/', [
  query('clientId').optional().isInt(),
  query('dealId').optional().isInt(),
  query('type').optional().trim(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { clientId, dealId, type, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const db = getDatabase();
    const userId = req.user.id;

    let whereClause = 'WHERE a.user_id = ?';
    const params = [userId];

    if (clientId) {
      whereClause += ' AND a.client_id = ?';
      params.push(clientId);
    }

    if (dealId) {
      whereClause += ' AND a.deal_id = ?';
      params.push(dealId);
    }

    if (type) {
      whereClause += ' AND a.type = ?';
      params.push(type);
    }

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM activities a ${whereClause}`;
    const totalResult = db.prepare(countQuery).get(...params);
    const total = totalResult.total;

    // Get activities with client and deal info
    const activitiesQuery = `
      SELECT 
        a.*,
        c.name as client_name,
        c.company as client_company,
        d.title as deal_title
      FROM activities a
      LEFT JOIN clients c ON a.client_id = c.id AND c.user_id = a.user_id
      LEFT JOIN deals d ON a.deal_id = d.id AND d.user_id = a.user_id
      ${whereClause}
      ORDER BY a.happened_at DESC
      LIMIT ? OFFSET ?
    `;
    
    const activities = db.prepare(activitiesQuery).all(...params, limit, offset);

    res.json({
      activities,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Get activities error:', error);
    res.status(500).json({ error: 'Failed to fetch activities' });
  }
});

// Create activity
router.post('/', [
  body('type').trim().isIn(['call', 'email', 'meeting', 'note', 'task']),
  body('summary').trim().isLength({ min: 1 }),
  body('description').optional().trim(),
  body('client_id').optional().isInt(),
  body('deal_id').optional().isInt(),
  body('happened_at').optional().isISO8601(),
  body('duration_minutes').optional().isInt({ min: 0 })
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      type, summary, description, client_id, deal_id, happened_at, duration_minutes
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
      INSERT INTO activities (user_id, type, summary, description, client_id, deal_id, happened_at, duration_minutes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(userId, type, summary, description, client_id, deal_id, happened_at, duration_minutes);

    const activity = db.prepare(`
      SELECT 
        a.*,
        c.name as client_name,
        c.company as client_company,
        d.title as deal_title
      FROM activities a
      LEFT JOIN clients c ON a.client_id = c.id
      LEFT JOIN deals d ON a.deal_id = d.id
      WHERE a.id = ?
    `).get(result.lastInsertRowid);

    logger.info(`Activity created: ${type} - ${summary} (ID: ${result.lastInsertRowid})`);

    res.status(201).json(activity);
  } catch (error) {
    logger.error('Create activity error:', error);
    res.status(500).json({ error: 'Failed to create activity' });
  }
});

// Delete activity
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    const userId = req.user.id;

    const activity = db.prepare('SELECT summary FROM activities WHERE id = ? AND user_id = ?').get(id, userId);
    if (!activity) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    db.prepare('DELETE FROM activities WHERE id = ? AND user_id = ?').run(id, userId);

    logger.info(`Activity deleted: ${activity.summary} (ID: ${id})`);

    res.json({ message: 'Activity deleted successfully' });
  } catch (error) {
    logger.error('Delete activity error:', error);
    res.status(500).json({ error: 'Failed to delete activity' });
  }
});

export default router;
