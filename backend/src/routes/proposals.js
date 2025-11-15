import express from 'express';
import { body, validationResult, query } from 'express-validator';
import { getDatabase } from '../db/init.js';
import { logger } from '../config/logger.js';
import { generateViewToken } from './proposalView.js';

const router = express.Router();

// Get all proposals with filters
router.get('/', [
  query('status').optional().trim(),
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

    const { status, clientId, dealId, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const db = getDatabase();
    const userId = req.user.id;

    let whereClause = 'WHERE p.user_id = ?';
    const params = [userId];

    if (status) {
      whereClause += ' AND p.status = ?';
      params.push(status);
    }

    if (clientId) {
      whereClause += ' AND p.client_id = ?';
      params.push(clientId);
    }

    if (dealId) {
      whereClause += ' AND p.deal_id = ?';
      params.push(dealId);
    }

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM proposals p ${whereClause}`;
    const totalResult = db.prepare(countQuery).get(...params);
    const total = totalResult.total;

    // Get proposals with client and deal info
    const proposalsQuery = `
      SELECT 
        p.*,
        c.name as client_name,
        c.company as client_company,
        c.email as client_email,
        d.title as deal_title
      FROM proposals p
      LEFT JOIN clients c ON p.client_id = c.id AND c.user_id = p.user_id
      LEFT JOIN deals d ON p.deal_id = d.id AND d.user_id = p.user_id
      ${whereClause}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `;
    
    const proposals = db.prepare(proposalsQuery).all(...params, limit, offset);

    res.json({
      proposals,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Get proposals error:', error);
    res.status(500).json({ error: 'Failed to fetch proposals' });
  }
});

// Get single proposal
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    const userId = req.user.id;

    const proposal = db.prepare(`
      SELECT 
        p.*,
        c.name as client_name,
        c.company as client_company,
        c.email as client_email,
        c.phone as client_phone,
        d.title as deal_title,
        d.value_cents as deal_value_cents
      FROM proposals p
      LEFT JOIN clients c ON p.client_id = c.id AND c.user_id = p.user_id
      LEFT JOIN deals d ON p.deal_id = d.id AND d.user_id = p.user_id
      WHERE p.id = ? AND p.user_id = ?
    `).get(id, userId);

    if (!proposal) {
      return res.status(404).json({ error: 'Proposal not found' });
    }

    res.json(proposal);
  } catch (error) {
    logger.error('Get proposal error:', error);
    res.status(500).json({ error: 'Failed to fetch proposal' });
  }
});

// Create proposal
router.post('/', [
  body('deal_id').isInt(),
  body('client_id').isInt(),
  body('title').trim().isLength({ min: 1 }),
  body('description').optional().trim(),
  body('value_cents').optional().isInt({ min: 0 }),
  body('currency').optional().trim(),
  body('valid_until').optional().isISO8601(),
  body('terms').optional().trim(),
  body('deliverables').optional().trim(),
  body('payment_terms').optional().trim()
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      deal_id,
      client_id,
      title,
      description,
      value_cents = 0,
      currency = 'GBP',
      valid_until,
      terms,
      deliverables,
      payment_terms
    } = req.body;

    const db = getDatabase();
    const userId = req.user.id;
    
    // Verify deal and client belong to user
    if (deal_id) {
      const deal = db.prepare('SELECT id FROM deals WHERE id = ? AND user_id = ?').get(deal_id, userId);
      if (!deal) {
        return res.status(400).json({ error: 'Deal not found' });
      }
    }
    if (client_id) {
      const client = db.prepare('SELECT id FROM clients WHERE id = ? AND user_id = ?').get(client_id, userId);
      if (!client) {
        return res.status(400).json({ error: 'Client not found' });
      }
    }
    
    // Generate unique view token
    const viewToken = generateViewToken();

    const result = db.prepare(`
      INSERT INTO proposals (
        user_id, deal_id, client_id, title, description, value_cents, currency,
        valid_until, terms, deliverables, payment_terms, status, view_token
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)
    `).run(
      userId, deal_id, client_id, title, description, value_cents, currency,
      valid_until, terms, deliverables, payment_terms, viewToken
    );
    const proposal = db.prepare('SELECT * FROM proposals WHERE id = ? AND user_id = ?').get(result.lastInsertRowid, userId);

    logger.info(`Proposal created: ${title} (ID: ${result.lastInsertRowid})`);

    res.status(201).json(proposal);
  } catch (error) {
    logger.error('Create proposal error:', error);
    res.status(500).json({ error: 'Failed to create proposal' });
  }
});

// Update proposal
router.put('/:id', [
  body('title').optional().trim().isLength({ min: 1 }),
  body('description').optional().trim(),
  body('value_cents').optional().isInt({ min: 0 }),
  body('valid_until').optional().isISO8601(),
  body('terms').optional().trim(),
  body('deliverables').optional().trim(),
  body('payment_terms').optional().trim()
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
    
    const existingProposal = db.prepare('SELECT id FROM proposals WHERE id = ? AND user_id = ?').get(id, userId);
    if (!existingProposal) {
      return res.status(404).json({ error: 'Proposal not found' });
    }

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

    const updateQuery = `UPDATE proposals SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`;
    db.prepare(updateQuery).run(...values);

    const updatedProposal = db.prepare('SELECT * FROM proposals WHERE id = ? AND user_id = ?').get(id, userId);

    logger.info(`Proposal updated: ${updatedProposal.title} (ID: ${id})`);

    res.json(updatedProposal);
  } catch (error) {
    logger.error('Update proposal error:', error);
    res.status(500).json({ error: 'Failed to update proposal' });
  }
});

// Send proposal
router.patch('/:id/send', async (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    const userId = req.user.id;

    // Get proposal with client details
    const proposal = db.prepare(`
      SELECT 
        p.*,
        c.name as client_name,
        c.company as client_company,
        c.email as client_email
      FROM proposals p
      LEFT JOIN clients c ON p.client_id = c.id
      WHERE p.id = ? AND p.user_id = ?
    `).get(id, userId);

    if (!proposal) {
      return res.status(404).json({ error: 'Proposal not found' });
    }

    if (proposal.status !== 'draft' && proposal.status !== 'sent') {
      return res.status(400).json({ error: 'Only draft or sent proposals can be sent' });
    }

    if (!proposal.client_email) {
      return res.status(400).json({ error: 'Client email not found. Please add an email address to the client.' });
    }

    // Send email if SMTP is configured
    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      try {
        const { sendEmail } = await import('../config/email.js');
        const { generateProposalEmail } = await import('../templates/proposalEmail.js');

        const client = {
          name: proposal.client_name,
          company: proposal.client_company,
          email: proposal.client_email
        };

        // Generate view URL
        const baseUrl = process.env.APP_URL || 'http://localhost:4000';
        const viewUrl = `${baseUrl}/api/proposal-view/${proposal.view_token}`;

        const { html, text } = generateProposalEmail(proposal, client, viewUrl);

        await sendEmail({
          to: proposal.client_email,
          subject: `Proposal: ${proposal.title}`,
          html,
          text
        });

        logger.info(`Proposal email sent to ${proposal.client_email}: ${proposal.title} (ID: ${id})`);
      } catch (emailError) {
        logger.error('Failed to send proposal email:', emailError);
        return res.status(500).json({ 
          error: 'Failed to send email. Please check your email configuration.',
          details: emailError.message 
        });
      }
    } else {
      logger.warn('SMTP not configured. Proposal marked as sent but email not sent.');
    }

    // Update proposal status
    db.prepare(`
      UPDATE proposals 
      SET status = 'sent', sent_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(id, userId);

    const updatedProposal = db.prepare('SELECT * FROM proposals WHERE id = ? AND user_id = ?').get(id, userId);

    logger.info(`Proposal sent: ${proposal.title} (ID: ${id})`);

    res.json(updatedProposal);
  } catch (error) {
    logger.error('Send proposal error:', error);
    res.status(500).json({ error: 'Failed to send proposal' });
  }
});

// Mark proposal as viewed
router.patch('/:id/viewed', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();

    // Note: This endpoint uses view_token, not user authentication
    const proposal = db.prepare('SELECT * FROM proposals WHERE id = ?').get(id);
    if (!proposal) {
      return res.status(404).json({ error: 'Proposal not found' });
    }

    db.prepare(`
      UPDATE proposals 
      SET viewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(id);

    const updatedProposal = db.prepare('SELECT * FROM proposals WHERE id = ?').get(id);

    res.json(updatedProposal);
  } catch (error) {
    logger.error('Mark proposal viewed error:', error);
    res.status(500).json({ error: 'Failed to mark proposal as viewed' });
  }
});

// Accept proposal
router.patch('/:id/accept', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    const userId = req.user.id;

    const proposal = db.prepare('SELECT * FROM proposals WHERE id = ? AND user_id = ?').get(id, userId);
    if (!proposal) {
      return res.status(404).json({ error: 'Proposal not found' });
    }

    if (proposal.status === 'accepted') {
      return res.status(400).json({ error: 'Proposal already accepted' });
    }

    db.prepare(`
      UPDATE proposals 
      SET status = 'accepted', accepted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(id, userId);

    // Update deal stage to negotiation or won
    db.prepare(`
      UPDATE deals 
      SET stage_key = 'negotiation', updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(proposal.deal_id, userId);

    const updatedProposal = db.prepare('SELECT * FROM proposals WHERE id = ? AND user_id = ?').get(id, userId);

    logger.info(`Proposal accepted: ${proposal.title} (ID: ${id})`);

    res.json(updatedProposal);
  } catch (error) {
    logger.error('Accept proposal error:', error);
    res.status(500).json({ error: 'Failed to accept proposal' });
  }
});

// Reject proposal
router.patch('/:id/reject', [
  body('rejection_reason').optional().trim()
], (req, res) => {
  try {
    const { id } = req.params;
    const { rejection_reason } = req.body;
    const db = getDatabase();
    const userId = req.user.id;

    const proposal = db.prepare('SELECT * FROM proposals WHERE id = ? AND user_id = ?').get(id, userId);
    if (!proposal) {
      return res.status(404).json({ error: 'Proposal not found' });
    }

    if (proposal.status === 'rejected') {
      return res.status(400).json({ error: 'Proposal already rejected' });
    }

    db.prepare(`
      UPDATE proposals 
      SET status = 'rejected', rejected_at = CURRENT_TIMESTAMP, 
          rejection_reason = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(rejection_reason, id, userId);

    const updatedProposal = db.prepare('SELECT * FROM proposals WHERE id = ? AND user_id = ?').get(id, userId);

    logger.info(`Proposal rejected: ${proposal.title} (ID: ${id})`);

    res.json(updatedProposal);
  } catch (error) {
    logger.error('Reject proposal error:', error);
    res.status(500).json({ error: 'Failed to reject proposal' });
  }
});

// Delete proposal
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    const userId = req.user.id;

    const proposal = db.prepare('SELECT title FROM proposals WHERE id = ? AND user_id = ?').get(id, userId);
    if (!proposal) {
      return res.status(404).json({ error: 'Proposal not found' });
    }

    db.prepare('DELETE FROM proposals WHERE id = ? AND user_id = ?').run(id, userId);

    logger.info(`Proposal deleted: ${proposal.title} (ID: ${id})`);

    res.json({ message: 'Proposal deleted successfully' });
  } catch (error) {
    logger.error('Delete proposal error:', error);
    res.status(500).json({ error: 'Failed to delete proposal' });
  }
});

export default router;
