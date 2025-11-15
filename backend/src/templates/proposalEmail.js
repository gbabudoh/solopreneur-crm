export function generateProposalEmail(proposal, client, viewUrl) {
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

  // HTML Email Template
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${proposal.title}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f5f5f5;
    }
    .container {
      background-color: #ffffff;
      border-radius: 8px;
      padding: 40px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      border-radius: 8px 8px 0 0;
      margin: -40px -40px 30px -40px;
    }
    .header h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 600;
    }
    .header p {
      margin: 10px 0 0 0;
      opacity: 0.9;
      font-size: 16px;
    }
    .section {
      margin-bottom: 30px;
    }
    .section h2 {
      color: #667eea;
      font-size: 20px;
      margin-bottom: 15px;
      border-bottom: 2px solid #667eea;
      padding-bottom: 8px;
    }
    .value-box {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 20px;
      border-radius: 8px;
      text-align: center;
      margin: 20px 0;
    }
    .value-box .label {
      font-size: 14px;
      opacity: 0.9;
      margin-bottom: 5px;
    }
    .value-box .amount {
      font-size: 36px;
      font-weight: bold;
      margin: 0;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
      margin: 20px 0;
    }
    .info-item {
      background-color: #f8f9fa;
      padding: 15px;
      border-radius: 6px;
    }
    .info-item .label {
      font-size: 12px;
      color: #6c757d;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 5px;
    }
    .info-item .value {
      font-size: 16px;
      font-weight: 600;
      color: #333;
    }
    .content {
      background-color: #f8f9fa;
      padding: 20px;
      border-radius: 6px;
      border-left: 4px solid #667eea;
      white-space: pre-wrap;
    }
    .footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #e9ecef;
      text-align: center;
      color: #6c757d;
      font-size: 14px;
    }
    .button {
      display: inline-block;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 12px 30px;
      text-decoration: none;
      border-radius: 6px;
      font-weight: 600;
      margin: 20px 0;
    }
    @media only screen and (max-width: 600px) {
      .info-grid {
        grid-template-columns: 1fr;
      }
      .container {
        padding: 20px;
      }
      .header {
        margin: -20px -20px 20px -20px;
        padding: 20px;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${proposal.title}</h1>
      <p>Proposal for ${client.name}${client.company ? ` • ${client.company}` : ''}</p>
    </div>

    ${proposal.description ? `
    <div class="section">
      <h2>Overview</h2>
      <div class="content">${proposal.description}</div>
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
      <div class="content">${proposal.deliverables}</div>
    </div>
    ` : ''}

    ${proposal.terms ? `
    <div class="section">
      <h2>Terms & Conditions</h2>
      <div class="content">${proposal.terms}</div>
    </div>
    ` : ''}

    ${proposal.payment_terms ? `
    <div class="section">
      <h2>Payment Terms</h2>
      <div class="content">${proposal.payment_terms}</div>
    </div>
    ` : ''}

    ${viewUrl ? `
    <div style="text-align: center; margin: 40px 0;">
      <a href="${viewUrl}" class="button" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 16px 40px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);">
        📄 View Full Proposal
      </a>
      <p style="margin-top: 15px; font-size: 14px; color: #6c757d;">
        Click the button above to view the complete proposal and accept it online
      </p>
    </div>
    ` : ''}

    <div class="footer">
      <p>Thank you for considering our proposal. If you have any questions, please don't hesitate to reach out.</p>
      <p style="margin-top: 20px;">
        <strong>Best regards,</strong><br>
        ${process.env.SMTP_FROM_NAME || 'Solopreneur CRM'}
      </p>
    </div>
  </div>
</body>
</html>
  `;

  // Plain text version
  const text = `
${proposal.title}
Proposal for ${client.name}${client.company ? ` • ${client.company}` : ''}

${proposal.description ? `OVERVIEW\n${proposal.description}\n\n` : ''}

TOTAL INVESTMENT: ${formatCurrency(proposal.value_cents)}

Proposal Date: ${formatDate(proposal.created_at)}
${proposal.valid_until ? `Valid Until: ${formatDate(proposal.valid_until)}\n` : ''}

${proposal.deliverables ? `DELIVERABLES\n${proposal.deliverables}\n\n` : ''}

${proposal.terms ? `TERMS & CONDITIONS\n${proposal.terms}\n\n` : ''}

${proposal.payment_terms ? `PAYMENT TERMS\n${proposal.payment_terms}\n\n` : ''}

${viewUrl ? `VIEW FULL PROPOSAL\n${viewUrl}\n\n` : ''}

Thank you for considering our proposal. If you have any questions, please don't hesitate to reach out.

Best regards,
${process.env.SMTP_FROM_NAME || 'Solopreneur CRM'}
  `.trim();

  return { html, text };
}
