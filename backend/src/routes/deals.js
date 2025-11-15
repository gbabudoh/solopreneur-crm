import express from 'express';
import { body, validationResult, query } from 'express-validator';
import { getDatabase } from '../db/init.js';
import { logger } from '../config/logger.js';

const router = express.Router();

// Get all deals with filters
router.get('/', [
  query('stage').optional().trim(),
  query('clientId').optional().isInt(),
  query('search').optional().trim(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 10000 })
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { stage, clientId, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const db = getDatabase();
    const userId = req.user.id;

    let whereClause = 'WHERE d.user_id = ?';
    const params = [userId];

    if (stage) {
      whereClause += ' AND d.stage_key = ?';
      params.push(stage);
    }

    if (clientId) {
      whereClause += ' AND d.client_id = ?';
      params.push(clientId);
    }

    if (search) {
      whereClause += ' AND (d.title LIKE ? OR d.description LIKE ? OR c.name LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total 
      FROM deals d
      LEFT JOIN clients c ON d.client_id = c.id
      ${whereClause}
    `;
    const totalResult = db.prepare(countQuery).get(...params);
    const total = totalResult.total;

    // Get deals with client info
    const dealsQuery = `
      SELECT 
        d.*,
        c.name as client_name,
        c.company as client_company,
        c.email as client_email,
        ps.label as stage_label,
        ps.color as stage_color,
        ps.order_index as stage_order
      FROM deals d
      LEFT JOIN clients c ON d.client_id = c.id
      LEFT JOIN pipeline_stages ps ON d.stage_key = ps.key
      ${whereClause}
      ORDER BY ps.order_index ASC, d.updated_at DESC
      LIMIT ? OFFSET ?
    `;
    
    const deals = db.prepare(dealsQuery).all(...params, limit, offset);

    res.json({
      deals,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Get deals error:', error);
    res.status(500).json({ error: 'Failed to fetch deals' });
  }
});

// Get single deal
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    const userId = req.user.id;

    const deal = db.prepare(`
      SELECT 
        d.*,
        c.name as client_name,
        c.company as client_company,
        c.email as client_email,
        c.phone as client_phone,
        ps.label as stage_label,
        ps.color as stage_color
      FROM deals d
      LEFT JOIN clients c ON d.client_id = c.id
      LEFT JOIN pipeline_stages ps ON d.stage_key = ps.key
      WHERE d.id = ? AND d.user_id = ?
    `).get(id, userId);

    if (!deal) {
      return res.status(404).json({ error: 'Deal not found' });
    }

    // Get related activities
    const activities = db.prepare(`
      SELECT * FROM activities
      WHERE deal_id = ? AND user_id = ?
      ORDER BY happened_at DESC
    `).all(id, userId);

    // Get related tasks
    const tasks = db.prepare(`
      SELECT * FROM tasks
      WHERE deal_id = ? AND user_id = ? AND status = 'open'
      ORDER BY due_date ASC
    `).all(id, userId);

    // Get related notes
    const notes = db.prepare(`
      SELECT * FROM notes
      WHERE deal_id = ? AND user_id = ?
      ORDER BY created_at DESC
    `).all(id, userId);

    res.json({
      ...deal,
      activities,
      tasks,
      notes
    });
  } catch (error) {
    logger.error('Get deal error:', error);
    res.status(500).json({ error: 'Failed to fetch deal' });
  }
});

// Create deal
router.post('/', [
  body('client_id').isInt(),
  body('title').trim().isLength({ min: 1 }),
  body('value_cents').optional().isInt({ min: 0 }),
  body('currency').optional().trim(),
  body('stage_key').trim().isLength({ min: 1 }),
  body('probability').optional().isInt({ min: 0, max: 100 }),
  body('expected_close_date').optional().isISO8601(),
  body('description').optional().trim()
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      client_id, title, description, value_cents = 0, currency = 'GBP',
      stage_key, probability = 0, expected_close_date
    } = req.body;

    const db = getDatabase();
    const userId = req.user.id;

    // Verify client exists and belongs to user
    const client = db.prepare('SELECT name FROM clients WHERE id = ? AND user_id = ?').get(client_id, userId);
    if (!client) {
      return res.status(400).json({ error: 'Client not found' });
    }

    // Verify stage exists
    const stage = db.prepare('SELECT label FROM pipeline_stages WHERE key = ?').get(stage_key);
    if (!stage) {
      return res.status(400).json({ error: 'Invalid pipeline stage' });
    }

    const result = db.prepare(`
      INSERT INTO deals (user_id, client_id, title, description, value_cents, currency, stage_key, probability, expected_close_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(userId, client_id, title, description, value_cents, currency, stage_key, probability, expected_close_date);

    const newDeal = db.prepare(`
      SELECT 
        d.*,
        c.name as client_name,
        c.company as client_company,
        ps.label as stage_label,
        ps.color as stage_color
      FROM deals d
      LEFT JOIN clients c ON d.client_id = c.id
      LEFT JOIN pipeline_stages ps ON d.stage_key = ps.key
      WHERE d.id = ?
    `).get(result.lastInsertRowid);

    logger.info(`Deal created: ${title} (ID: ${result.lastInsertRowid})`);

    res.status(201).json(newDeal);
  } catch (error) {
    logger.error('Create deal error:', error);
    res.status(500).json({ error: 'Failed to create deal' });
  }
});

// Update deal
router.put('/:id', [
  body('title').optional().trim().isLength({ min: 1 }),
  body('description').optional().trim(),
  body('value_cents').optional().isInt({ min: 0 }),
  body('currency').optional().trim(),
  body('stage_key').optional().trim().isLength({ min: 1 }),
  body('probability').optional().isInt({ min: 0, max: 100 }),
  body('expected_close_date').optional().isISO8601(),
  body('actual_close_date').optional().isISO8601(),
  body('status').optional().isIn(['open', 'won', 'lost'])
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

    // Check if deal exists and belongs to user
    const existingDeal = db.prepare('SELECT id FROM deals WHERE id = ? AND user_id = ?').get(id, userId);
    if (!existingDeal) {
      return res.status(404).json({ error: 'Deal not found' });
    }

    // Verify stage if provided
    if (updates.stage_key) {
      const stage = db.prepare('SELECT label FROM pipeline_stages WHERE key = ?').get(updates.stage_key);
      if (!stage) {
        return res.status(400).json({ error: 'Invalid pipeline stage' });
      }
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

    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id, userId);

    const updateQuery = `UPDATE deals SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`;
    db.prepare(updateQuery).run(...values);

    const updatedDeal = db.prepare(`
      SELECT 
        d.*,
        c.name as client_name,
        c.company as client_company,
        ps.label as stage_label,
        ps.color as stage_color
      FROM deals d
      LEFT JOIN clients c ON d.client_id = c.id
      LEFT JOIN pipeline_stages ps ON d.stage_key = ps.key
      WHERE d.id = ?
    `).get(id);

    logger.info(`Deal updated: ${updatedDeal.title} (ID: ${id})`);

    res.json(updatedDeal);
  } catch (error) {
    logger.error('Update deal error:', error);
    res.status(500).json({ error: 'Failed to update deal' });
  }
});

// Update deal stage
router.patch('/:id/stage', [
  body('stage_key').trim().isLength({ min: 1 })
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { stage_key } = req.body;
    const db = getDatabase();
    const userId = req.user.id;

    // Verify deal exists and belongs to user
    const deal = db.prepare('SELECT title FROM deals WHERE id = ? AND user_id = ?').get(id, userId);
    if (!deal) {
      return res.status(404).json({ error: 'Deal not found' });
    }

    // Verify stage exists
    const stage = db.prepare('SELECT label FROM pipeline_stages WHERE key = ?').get(stage_key);
    if (!stage) {
      return res.status(400).json({ error: 'Invalid pipeline stage' });
    }

    db.prepare('UPDATE deals SET stage_key = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?')
      .run(stage_key, id, userId);

    const updatedDeal = db.prepare(`
      SELECT 
        d.*,
        c.name as client_name,
        c.company as client_company,
        ps.label as stage_label,
        ps.color as stage_color
      FROM deals d
      LEFT JOIN clients c ON d.client_id = c.id
      LEFT JOIN pipeline_stages ps ON d.stage_key = ps.key
      WHERE d.id = ?
    `).get(id);

    logger.info(`Deal stage updated: ${deal.title} -> ${stage.label} (ID: ${id})`);

    res.json(updatedDeal);
  } catch (error) {
    logger.error('Update deal stage error:', error);
    res.status(500).json({ error: 'Failed to update deal stage' });
  }
});

// Delete deal
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    const userId = req.user.id;

    const deal = db.prepare('SELECT title FROM deals WHERE id = ? AND user_id = ?').get(id, userId);
    if (!deal) {
      return res.status(404).json({ error: 'Deal not found' });
    }

    db.prepare('DELETE FROM deals WHERE id = ? AND user_id = ?').run(id, userId);

    logger.info(`Deal deleted: ${deal.title} (ID: ${id})`);

    res.json({ message: 'Deal deleted successfully' });
  } catch (error) {
    logger.error('Delete deal error:', error);
    res.status(500).json({ error: 'Failed to delete deal' });
  }
});

export default router;
