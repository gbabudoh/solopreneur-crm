import express from 'express';
import { getDatabase } from '../db/init.js';
import { logger } from '../config/logger.js';
import crypto from 'crypto';

const router = express.Router();

// Generate unique view token for proposal
export function generateViewToken() {
  return crypto.randomBytes(32).toString('hex');
}

// Public route - view proposal (no auth required)
router.get('/:token', (req, res) => {
  try {
    const { token } = req.params;
    const db = getDatabase();

    // Get proposal by view token
    const proposal = db.prepare(`
      SELECT 
        p.*,
        c.name as client_name,
        c.company as client_company,
        c.email as client_email
      FROM proposals p
      LEFT JOIN clients c ON p.client_id = c.id
      WHERE p.view_token = ?
    `).get(token);

    if (!proposal) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Proposal Not Found</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
            h1 { color: #e74c3c; }
          </style>
        </head>
        <body>
          <h1>Proposal Not Found</h1>
          <p>This proposal link is invalid or has expired.</p>
        </body>
        </html>
      `);
    }

    // Mark as viewed if not already viewed
    if (!proposal.viewed_at) {
      db.prepare(`
        UPDATE proposals 
        SET viewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(proposal.id);
      
      logger.info(`Proposal viewed by client: ${proposal.title} (ID: ${proposal.id})`);
    }

    // Generate HTML page
    const html = generateProposalViewPage(proposal);
    res.send(html);
  } catch (error) {
    logger.error('View proposal error:', error);
    res.status(500).send('Error loading proposal');
  }
});

// Accept proposal via public link
router.post('/:token/accept', (req, res) => {
  try {
    const { token } = req.params;
    const db = getDatabase();

    const proposal = db.prepare('SELECT * FROM proposals WHERE view_token = ?').get(token);
    
    if (!proposal) {
      return res.status(404).json({ error: 'Proposal not found' });
    }

    if (proposal.status === 'accepted') {
      return res.json({ message: 'Proposal already accepted', status: 'accepted' });
    }

    // Update proposal status
    db.prepare(`
      UPDATE proposals 
      SET status = 'accepted', accepted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(proposal.id);

    // Update deal stage to negotiation
    db.prepare(`
      UPDATE deals 
      SET stage_key = 'negotiation', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(proposal.deal_id);

    logger.info(`Proposal accepted via public link: ${proposal.title} (ID: ${proposal.id})`);

    res.json({ message: 'Proposal accepted successfully!', status: 'accepted' });
  } catch (error) {
    logger.error('Accept proposal error:', error);
    res.status(500).json({ error: 'Failed to accept proposal' });
  }
});

function generateProposalViewPage(proposal) {
  const formatCurrency = (cents) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: proposal.currency || 'GBP',
    }).format(cents / 100);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';
    return new Date(dateString).toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const isExpired = proposal.valid_until && new Date(proposal.valid_until) < new Date();
  const canAccept = proposal.status === 'sent' && !isExpired;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${proposal.title}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 20px;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 40px;
      text-align: center;
    }
    .header h1 {
      font-size: 32px;
      margin-bottom: 10px;
      font-weight: 600;
    }
    .header p {
      font-size: 18px;
      opacity: 0.95;
    }
    .status-badge {
      display: inline-block;
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 14px;
      font-weight: 600;
      margin-top: 15px;
    }
    .status-sent { background: rgba(255,255,255,0.2); color: white; }
    .status-accepted { background: #10b981; color: white; }
    .status-expired { background: #ef4444; color: white; }
    .content {
      padding: 40px;
    }
    .section {
      margin-bottom: 35px;
    }
    .section h2 {
      color: #667eea;
      font-size: 22px;
      margin-bottom: 15px;
      padding-bottom: 10px;
      border-bottom: 2px solid #667eea;
    }
    .value-box {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      border-radius: 12px;
      text-align: center;
      margin: 30px 0;
      box-shadow: 0 10px 30px rgba(102, 126, 234, 0.3);
    }
    .value-box .label {
      font-size: 16px;
      opacity: 0.9;
      margin-bottom: 10px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .value-box .amount {
      font-size: 48px;
      font-weight: bold;
      margin: 0;
    }
    .info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin: 25px 0;
    }
    .info-item {
      background: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      border-left: 4px solid #667eea;
    }
    .info-item .label {
      font-size: 12px;
      color: #6c757d;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 8px;
      font-weight: 600;
    }
    .info-item .value {
      font-size: 18px;
      font-weight: 600;
      color: #333;
    }
    .text-content {
      background: #f8f9fa;
      padding: 25px;
      border-radius: 8px;
      border-left: 4px solid #667eea;
      white-space: pre-wrap;
      line-height: 1.8;
    }
    .action-buttons {
      display: flex;
      gap: 15px;
      margin-top: 40px;
      padding-top: 30px;
      border-top: 2px solid #e9ecef;
    }
    .btn {
      flex: 1;
      padding: 16px 32px;
      border: none;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      text-align: center;
      text-decoration: none;
      display: inline-block;
    }
    .btn-accept {
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
      box-shadow: 0 4px 15px rgba(16, 185, 129, 0.3);
    }
    .btn-accept:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(16, 185, 129, 0.4);
    }
    .btn-accept:disabled {
      background: #9ca3af;
      cursor: not-allowed;
      transform: none;
    }
    .btn-contact {
      background: white;
      color: #667eea;
      border: 2px solid #667eea;
    }
    .btn-contact:hover {
      background: #667eea;
      color: white;
    }
    .footer {
      background: #f8f9fa;
      padding: 30px 40px;
      text-align: center;
      color: #6c757d;
      font-size: 14px;
    }
    .success-message {
      background: #d1fae5;
      border: 2px solid #10b981;
      color: #065f46;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
      text-align: center;
      font-weight: 600;
      display: none;
    }
    .success-message.show {
      display: block;
    }
    @media (max-width: 600px) {
      .header { padding: 30px 20px; }
      .header h1 { font-size: 24px; }
      .content { padding: 30px 20px; }
      .value-box .amount { font-size: 36px; }
      .action-buttons { flex-direction: column; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${proposal.title}</h1>
      <p>For ${proposal.client_name}${proposal.client_company ? ` • ${proposal.client_company}` : ''}</p>
      <span class="status-badge ${
        proposal.status === 'accepted' ? 'status-accepted' : 
        isExpired ? 'status-expired' : 
        'status-sent'
      }">
        ${proposal.status === 'accepted' ? '✓ Accepted' : isExpired ? 'Expired' : 'Awaiting Response'}
      </span>
    </div>

    <div class="content">
      <div id="successMessage" class="success-message">
        ✓ Proposal accepted successfully! We'll be in touch soon.
      </div>

      ${proposal.description ? `
      <div class="section">
        <h2>Overview</h2>
        <div class="text-content">${proposal.description}</div>
      </div>
      ` : ''}

      <div class="value-box">
        <div class="label">Total Investment</div>
        <div class="amount">${formatCurrency(proposal.value_cents)}</div>
      </div>

      <div class="info-grid">
        <div class="info-item">
          <div class="label">Proposal Date</div>
          <div class="value">${formatDate(proposal.created_at)}</div>
        </div>
        ${proposal.valid_until ? `
        <div class="info-item">
          <div class="label">Valid Until</div>
          <div class="value">${formatDate(proposal.valid_until)}</div>
        </div>
        ` : ''}
      </div>

      ${proposal.deliverables ? `
      <div class="section">
        <h2>Deliverables</h2>
        <div class="text-content">${proposal.deliverables}</div>
      </div>
      ` : ''}

      ${proposal.terms ? `
      <div class="section">
        <h2>Terms & Conditions</h2>
        <div class="text-content">${proposal.terms}</div>
      </div>
      ` : ''}

      ${proposal.payment_terms ? `
      <div class="section">
        <h2>Payment Terms</h2>
        <div class="text-content">${proposal.payment_terms}</div>
      </div>
      ` : ''}

      <div class="action-buttons">
        ${canAccept ? `
        <button id="acceptBtn" class="btn btn-accept" onclick="acceptProposal()">
          ✓ Accept Proposal
        </button>
        ` : ''}
        ${proposal.client_email ? `
        <a href="mailto:${proposal.client_email}" class="btn btn-contact">
          Contact Us
        </a>
        ` : ''}
      </div>
    </div>

    <div class="footer">
      <p>Thank you for considering our proposal.</p>
      <p style="margin-top: 10px;">If you have any questions, please don't hesitate to reach out.</p>
    </div>
  </div>

  <script>
    async function acceptProposal() {
      const btn = document.getElementById('acceptBtn');
      const successMsg = document.getElementById('successMessage');
      
      btn.disabled = true;
      btn.textContent = 'Processing...';
      
      try {
        const response = await fetch(window.location.pathname + '/accept', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        
        const data = await response.json();
        
        if (response.ok) {
          successMsg.classList.add('show');
          btn.textContent = '✓ Accepted';
          btn.style.background = '#10b981';
          
          // Scroll to success message
          successMsg.scrollIntoView({ behavior: 'smooth', block: 'center' });
          
          // Reload page after 2 seconds to show updated status
          setTimeout(() => window.location.reload(), 2000);
        } else {
          alert(data.error || 'Failed to accept proposal');
          btn.disabled = false;
          btn.textContent = '✓ Accept Proposal';
        }
      } catch (error) {
        alert('Failed to accept proposal. Please try again.');
        btn.disabled = false;
        btn.textContent = '✓ Accept Proposal';
      }
    }
  </script>
</body>
</html>
  `;
}

export default router;
