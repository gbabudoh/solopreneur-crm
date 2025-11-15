import express from 'express';
import { query, validationResult } from 'express-validator';
import { getDatabase } from '../db/init.js';
import { logger } from '../config/logger.js';

const router = express.Router();

// Pipeline summary
router.get('/pipeline-summary', (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.id;

    // Get deals by stage
    const pipelineData = db.prepare(`
      SELECT 
        ps.key,
        ps.label,
        ps.color,
        ps.order_index,
        COUNT(d.id) as deal_count,
        COALESCE(SUM(d.value_cents), 0) as total_value_cents,
        COALESCE(AVG(d.probability), 0) as avg_probability
      FROM pipeline_stages ps
      LEFT JOIN deals d ON ps.key = d.stage_key AND d.status = 'open' AND d.user_id = ?
      GROUP BY ps.key, ps.label, ps.color, ps.order_index
      ORDER BY ps.order_index
    `).all(userId);

    // Get total pipeline value
    const totalValue = db.prepare(`
      SELECT 
        COALESCE(SUM(value_cents), 0) as total_value_cents,
        COUNT(*) as total_deals
      FROM deals 
      WHERE status = 'open' AND user_id = ?
    `).get(userId);

    // Get won/lost this month
    const currentMonth = new Date().toISOString().substring(0, 7);
    const monthlyStats = db.prepare(`
      SELECT 
        status,
        COUNT(*) as count,
        COALESCE(SUM(value_cents), 0) as value_cents
      FROM deals 
      WHERE strftime('%Y-%m', actual_close_date) = ? AND status IN ('won', 'lost') AND user_id = ?
      GROUP BY status
    `).all(currentMonth, userId);

    res.json({
      pipeline: pipelineData,
      totals: totalValue,
      monthly: monthlyStats
    });
  } catch (error) {
    logger.error('Pipeline summary error:', error);
    res.status(500).json({ error: 'Failed to generate pipeline summary' });
  }
});

// Activity heatmap
router.get('/activity-heatmap', [
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601()
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { from, to } = req.query;
    const db = getDatabase();
    const userId = req.user.id;

    let whereClause = 'WHERE user_id = ?';
    const params = [userId];

    if (from) {
      whereClause += ' AND DATE(happened_at) >= ?';
      params.push(from);
    }

    if (to) {
      whereClause += ' AND DATE(happened_at) <= ?';
      params.push(to);
    }

    // Get activity count by date
    const activityData = db.prepare(`
      SELECT 
        DATE(happened_at) as date,
        type,
        COUNT(*) as count
      FROM activities
      ${whereClause}
      GROUP BY DATE(happened_at), type
      ORDER BY date DESC
    `).all(...params);

    res.json({ activities: activityData });
  } catch (error) {
    logger.error('Activity heatmap error:', error);
    res.status(500).json({ error: 'Failed to generate activity heatmap' });
  }
});

// Client statistics
router.get('/client-stats', (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.id;

    // Total clients
    const totalClients = db.prepare('SELECT COUNT(*) as count FROM clients WHERE user_id = ?').get(userId);

    // Clients by source
    const clientsBySource = db.prepare(`
      SELECT 
        COALESCE(source, 'Unknown') as source,
        COUNT(*) as count
      FROM clients
      WHERE user_id = ?
      GROUP BY source
      ORDER BY count DESC
    `).all(userId);

    // Top clients by deal value
    const topClients = db.prepare(`
      SELECT 
        c.name,
        c.company,
        COUNT(d.id) as deal_count,
        COALESCE(SUM(d.value_cents), 0) as total_value_cents
      FROM clients c
      LEFT JOIN deals d ON c.id = d.client_id AND d.user_id = c.user_id
      WHERE c.user_id = ?
      GROUP BY c.id, c.name, c.company
      ORDER BY total_value_cents DESC
      LIMIT 10
    `).all(userId);

    res.json({
      total: totalClients,
      bySource: clientsBySource,
      topClients
    });
  } catch (error) {
    logger.error('Client stats error:', error);
    res.status(500).json({ error: 'Failed to generate client statistics' });
  }
});

// Task statistics
router.get('/task-stats', (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.id;

    // Task counts by status
    const taskCounts = db.prepare(`
      SELECT 
        status,
        COUNT(*) as count
      FROM tasks
      WHERE user_id = ?
      GROUP BY status
    `).all(userId);

    // Overdue tasks
    const today = new Date().toISOString().split('T')[0];
    const overdueTasks = db.prepare(`
      SELECT COUNT(*) as count
      FROM tasks
      WHERE due_date < ? AND status = 'open' AND user_id = ?
    `).get(today, userId);

    // Tasks due today
    const todayTasks = db.prepare(`
      SELECT COUNT(*) as count
      FROM tasks
      WHERE due_date = ? AND status = 'open' AND user_id = ?
    `).get(today, userId);

    // Tasks by priority
    const tasksByPriority = db.prepare(`
      SELECT 
        priority,
        COUNT(*) as count
      FROM tasks
      WHERE status = 'open' AND user_id = ?
      GROUP BY priority
    `).all(userId);

    res.json({
      counts: taskCounts,
      overdue: overdueTasks,
      today: todayTasks,
      byPriority: tasksByPriority
    });
  } catch (error) {
    logger.error('Task stats error:', error);
    res.status(500).json({ error: 'Failed to generate task statistics' });
  }
});

export default router;
