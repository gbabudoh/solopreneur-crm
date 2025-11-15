import express from 'express';
import { body, validationResult, query } from 'express-validator';
import { getDatabase } from '../db/init.js';
import { logger } from '../config/logger.js';

const router = express.Router();

// Get notes with filters
router.get('/', [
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

    const { clientId, dealId, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const db = getDatabase();
    const userId = req.user.id;

    let whereClause = 'WHERE n.user_id = ?';
    const params = [userId];

    if (clientId) {
      whereClause += ' AND n.client_id = ?';
      params.push(clientId);
    }

    if (dealId) {
      whereClause += ' AND n.deal_id = ?';
      params.push(dealId);
    }

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM notes n ${whereClause}`;
    const totalResult = db.prepare(countQuery).get(...params);
    const total = totalResult.total;

    // Get notes with client and deal info
    const notesQuery = `
      SELECT 
        n.*,
        c.name as client_name,
        c.company as client_company,
        d.title as deal_title
      FROM notes n
      LEFT JOIN clients c ON n.client_id = c.id AND c.user_id = n.user_id
      LEFT JOIN deals d ON n.deal_id = d.id AND d.user_id = n.user_id
      ${whereClause}
      ORDER BY n.updated_at DESC
      LIMIT ? OFFSET ?
    `;
    
    const notes = db.prepare(notesQuery).all(...params, limit, offset);

    res.json({
      notes,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Get notes error:', error);
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

// Get single note
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    const userId = req.user.id;

    const note = db.prepare(`
      SELECT 
        n.*,
        c.name as client_name,
        c.company as client_company,
        d.title as deal_title
      FROM notes n
      LEFT JOIN clients c ON n.client_id = c.id AND c.user_id = n.user_id
      LEFT JOIN deals d ON n.deal_id = d.id AND d.user_id = n.user_id
      WHERE n.id = ? AND n.user_id = ?
    `).get(id, userId);

    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }

    res.json(note);
  } catch (error) {
    logger.error('Get note error:', error);
    res.status(500).json({ error: 'Failed to fetch note' });
  }
});

// Create note
router.post('/', [
  body('content').trim().isLength({ min: 1 }),
  body('title').optional().trim(),
  body('client_id').optional().isInt(),
  body('deal_id').optional().isInt(),
  body('is_private').optional().isBoolean()
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      content, title, client_id, deal_id, is_private = false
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
      INSERT INTO notes (user_id, content, title, client_id, deal_id, is_private)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(userId, content, title, client_id, deal_id, is_private ? 1 : 0);

    const note = db.prepare(`
      SELECT 
        n.*,
        c.name as client_name,
        c.company as client_company,
        d.title as deal_title
      FROM notes n
      LEFT JOIN clients c ON n.client_id = c.id
      LEFT JOIN deals d ON n.deal_id = d.id
      WHERE n.id = ?
    `).get(result.lastInsertRowid);

    logger.info(`Note created: ${title || 'Untitled'} (ID: ${result.lastInsertRowid})`);

    res.status(201).json(note);
  } catch (error) {
    logger.error('Create note error:', error);
    res.status(500).json({ error: 'Failed to create note' });
  }
});

// Update note
router.put('/:id', [
  body('content').optional().trim().isLength({ min: 1 }),
  body('title').optional().trim(),
  body('is_private').optional().isBoolean()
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
    
    // Check if note exists and belongs to user
    const existingNote = db.prepare('SELECT id FROM notes WHERE id = ? AND user_id = ?').get(id, userId);
    if (!existingNote) {
      return res.status(404).json({ error: 'Note not found' });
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

    const updateQuery = `UPDATE notes SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`;
    db.prepare(updateQuery).run(...values);

    const updatedNote = db.prepare(`
      SELECT 
        n.*,
        c.name as client_name,
        c.company as client_company,
        d.title as deal_title
      FROM notes n
      LEFT JOIN clients c ON n.client_id = c.id
      LEFT JOIN deals d ON n.deal_id = d.id
      WHERE n.id = ?
    `).get(id);

    logger.info(`Note updated: ${updatedNote.title || 'Untitled'} (ID: ${id})`);

    res.json(updatedNote);
  } catch (error) {
    logger.error('Update note error:', error);
    res.status(500).json({ error: 'Failed to update note' });
  }
});

// Delete note
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    const userId = req.user.id;

    const note = db.prepare('SELECT title FROM notes WHERE id = ? AND user_id = ?').get(id, userId);
    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }

    db.prepare('DELETE FROM notes WHERE id = ? AND user_id = ?').run(id, userId);

    logger.info(`Note deleted: ${note.title || 'Untitled'} (ID: ${id})`);

    res.json({ message: 'Note deleted successfully' });
  } catch (error) {
    logger.error('Delete note error:', error);
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

export default router;
