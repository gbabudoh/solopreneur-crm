import nodemailer from 'nodemailer';
import { logger } from './logger.js';

// Create reusable transporter
let transporter = null;

export function getEmailTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      tls: {
        rejectUnauthorized: process.env.SMTP_REJECT_UNAUTHORIZED !== 'false'
      }
    });

    logger.info('Email transporter configured');
  }

  return transporter;
}

// Verify email configuration
export async function verifyEmailConfig() {
  try {
    const transporter = getEmailTransporter();
    await transporter.verify();
    logger.info('Email configuration verified successfully');
    return true;
  } catch (error) {
    logger.error('Email configuration verification failed:', error);
    return false;
  }
}

// Send email helper
export async function sendEmail({ to, subject, html, text }) {
  try {
    const transporter = getEmailTransporter();
    
    const mailOptions = {
      from: `"${process.env.SMTP_FROM_NAME || 'Solopreneur CRM'}" <${process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER}>`,
      to,
      subject,
      text,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    logger.info(`Email sent successfully to ${to}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error('Failed to send email:', error);
    throw error;
  }
}
