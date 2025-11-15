import express from 'express';
import { body, validationResult, query } from 'express-validator';
import { getDatabase } from '../db/init.js';
import { logger } from '../config/logger.js';

const router = express.Router();

// Get all clients with search and pagination
router.get('/', [
  query('search').optional().trim(),
  query('tag').optional().trim(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 10000 })
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { search, tag, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const db = getDatabase();
    const userId = req.user.id;

    let whereClause = 'WHERE c.user_id = ?';
    const params = [userId];

    if (search) {
      whereClause += ' AND (name LIKE ? OR company LIKE ? OR email LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (tag) {
      whereClause += ' AND tags LIKE ?';
      params.push(`%${tag}%`);
    }

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM clients c ${whereClause}`;
    const totalResult = db.prepare(countQuery).get(...params);
    const total = totalResult.total;

    // Get clients
    const clientsQuery = `
      SELECT 
        c.*,
        COUNT(d.id) as deal_count,
        COALESCE(SUM(d.value_cents), 0) as total_value_cents
      FROM clients c
      LEFT JOIN deals d ON c.id = d.client_id AND d.user_id = c.user_id AND d.status = 'open'
      ${whereClause}
      GROUP BY c.id
      ORDER BY c.updated_at DESC
      LIMIT ? OFFSET ?
    `;
    
    const clients = db.prepare(clientsQuery).all(...params, limit, offset);

    res.json({
      clients,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Get clients error:', error);
    res.status(500).json({ error: 'Failed to fetch clients' });
  }
});

// Get single client
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    const userId = req.user.id;

    const client = db.prepare('SELECT * FROM clients WHERE id = ? AND user_id = ?').get(id, userId);
    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }

    // Get related deals
    const deals = db.prepare(`
      SELECT d.*, ps.label as stage_label, ps.color as stage_color
      FROM deals d
      LEFT JOIN pipeline_stages ps ON d.stage_key = ps.key
      WHERE d.client_id = ?
      ORDER BY d.updated_at DESC
    `).all(id);

    // Get recent activities
    const activities = db.prepare(`
      SELECT * FROM activities
      WHERE client_id = ?
      ORDER BY happened_at DESC
      LIMIT 10
    `).all(id);

    // Get open tasks
    const tasks = db.prepare(`
      SELECT * FROM tasks
      WHERE client_id = ? AND status = 'open'
      ORDER BY due_date ASC
    `).all(id);

    // Get notes
    const notes = db.prepare(`
      SELECT * FROM notes
      WHERE client_id = ?
      ORDER BY created_at DESC
    `).all(id);

    res.json({
      ...client,
      deals,
      activities,
      tasks,
      notes
    });
  } catch (error) {
    logger.error('Get client error:', error);
    res.status(500).json({ error: 'Failed to fetch client' });
  }
});

// Create client
router.post('/', [
  body('name').trim().isLength({ min: 1 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('phone').optional().trim(),
  body('company').optional().trim(),
  body('website').optional().trim(),
  body('source').optional().trim(),
  body('tags').optional().trim(),
  body('notes').optional().trim()
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      name, email, phone, company, website, address, source, tags, notes
    } = req.body;

    const db = getDatabase();
    const userId = req.user.id;

    const result = db.prepare(`
      INSERT INTO clients (user_id, name, email, phone, company, website, address, source, tags, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(userId, name, email, phone, company, website, address, source, tags, notes);

    const client = db.prepare('SELECT * FROM clients WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId);

    logger.info(`Client created: ${name} (ID: ${result.lastInsertRowid})`);

    res.status(201).json(client);
  } catch (error) {
    logger.error('Create client error:', error);
    res.status(500).json({ error: 'Failed to create client' });
  }
});

// Update client
router.put('/:id', [
  body('name').optional().trim().isLength({ min: 1 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('phone').optional().trim(),
  body('company').optional().trim(),
  body('website').optional().trim(),
  body('source').optional().trim(),
  body('tags').optional().trim(),
  body('notes').optional().trim()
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

    // Check if client exists and belongs to user
    const existingClient = db.prepare('SELECT id FROM clients WHERE id = ? AND user_id = ?').get(id, userId);
    if (!existingClient) {
      return res.status(404).json({ error: 'Client not found' });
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
    values.push(id);

    values.push(userId);
    const updateQuery = `UPDATE clients SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`;
    db.prepare(updateQuery).run(...values);

    const updatedClient = db.prepare('SELECT * FROM clients WHERE id = ? AND user_id = ?').get(id, userId);

    logger.info(`Client updated: ${updatedClient.name} (ID: ${id})`);

    res.json(updatedClient);
  } catch (error) {
    logger.error('Update client error:', error);
    res.status(500).json({ error: 'Failed to update client' });
  }
});

// Delete client
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    const userId = req.user.id;

    const client = db.prepare('SELECT name FROM clients WHERE id = ? AND user_id = ?').get(id, userId);
    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }

    db.prepare('DELETE FROM clients WHERE id = ? AND user_id = ?').run(id, userId);

    logger.info(`Client deleted: ${client.name} (ID: ${id})`);

    res.json({ message: 'Client deleted successfully' });
  } catch (error) {
    logger.error('Delete client error:', error);
    res.status(500).json({ error: 'Failed to delete client' });
  }
});

export default router;
