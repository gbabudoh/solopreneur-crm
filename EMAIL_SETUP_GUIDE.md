# Email Setup Guide - Nodemailer with Private SMTP Server

## Overview
The CRM now supports sending proposal emails directly through your private email server using Nodemailer. When you click "Send Proposal", it will automatically email the proposal to your client.

## Configuration Steps

### 1. Update Your `.env` File

Add these email configuration variables to your `backend/.env` file:

```env
# Email Configuration (SMTP)
SMTP_HOST=mail.yourdomain.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=proposals@yourdomain.com
SMTP_PASS=your-secure-password
SMTP_FROM_NAME=Your Company Name
SMTP_FROM_EMAIL=proposals@yourdomain.com
SMTP_REJECT_UNAUTHORIZED=true
```

### 2. SMTP Configuration Details

#### Common SMTP Settings:

**Gmail (Personal)**
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password  # Use App Password, not regular password
```
Note: Enable 2FA and create an App Password at https://myaccount.google.com/apppasswords

**Gmail Workspace / Google Workspace**
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=proposals@yourdomain.com
SMTP_PASS=your-app-password
```

**Microsoft 365 / Outlook**
```env
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=proposals@yourdomain.com
SMTP_PASS=your-password
```

**cPanel / WHM Email**
```env
SMTP_HOST=mail.yourdomain.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=proposals@yourdomain.com
SMTP_PASS=your-email-password
```

**Custom SMTP Server**
```env
SMTP_HOST=smtp.yourdomain.com
SMTP_PORT=587  # or 465 for SSL, 25 for unencrypted
SMTP_SECURE=false  # true for port 465
SMTP_USER=your-username
SMTP_PASS=your-password
```

### 3. Port Selection Guide

- **Port 587** (Recommended) - TLS/STARTTLS
  - Set `SMTP_SECURE=false`
  - Most modern and secure
  - Works with most firewalls

- **Port 465** - SSL/TLS
  - Set `SMTP_SECURE=true`
  - Older but still secure
  - Some providers prefer this

- **Port 25** - Unencrypted (Not Recommended)
  - Only use for internal servers
  - Not secure for production

### 4. Security Settings

**SMTP_REJECT_UNAUTHORIZED**
- `true` (default) - Reject self-signed certificates
- `false` - Accept self-signed certificates (only for development/internal servers)

### 5. Sender Information

**SMTP_FROM_NAME**
- The name that appears in the "From" field
- Example: "Acme Corp Proposals", "John's Consulting", "Your Company Name"

**SMTP_FROM_EMAIL**
- The email address shown as sender
- Can be different from SMTP_USER
- Example: `noreply@yourdomain.com`, `proposals@yourdomain.com`

## Testing Your Configuration

### 1. Restart the Backend Server
After updating `.env`, restart your backend:
```bash
cd backend
npm start
```

### 2. Check Server Logs
Look for this message in the console:
```
info: Email transporter configured
```

### 3. Send a Test Proposal
1. Go to Proposals page
2. Create a new proposal
3. Make sure the client has an email address
4. Click "Send" button
5. Check server logs for:
   ```
   info: Email sent successfully to client@email.com: <messageId>
   ```

## Email Template

The proposal email includes:
- ✅ Professional HTML design with gradient header
- ✅ Proposal title and client name
- ✅ Overview/description
- ✅ Total investment (highlighted)
- ✅ Proposal date and validity
- ✅ Deliverables section
- ✅ Terms & conditions
- ✅ Payment terms
- ✅ Mobile-responsive design
- ✅ Plain text fallback

## Troubleshooting

### Error: "Failed to send email"

**Check 1: SMTP Credentials**
- Verify SMTP_HOST, SMTP_USER, and SMTP_PASS are correct
- For Gmail, use App Password, not regular password

**Check 2: Port and Security**
- Try port 587 with `SMTP_SECURE=false`
- Or port 465 with `SMTP_SECURE=true`

**Check 3: Firewall**
- Ensure your server can connect to SMTP port
- Check if ISP blocks SMTP ports

**Check 4: Authentication**
- Some servers require "Less secure app access" to be enabled
- Check your email provider's SMTP documentation

### Error: "Client email not found"
- Make sure the client has an email address in their profile
- Edit the client and add their email

### Email Not Received

**Check 1: Spam Folder**
- Check client's spam/junk folder
- Add your domain to their safe senders list

**Check 2: Server Logs**
- Look for "Email sent successfully" message
- Check for any error messages

**Check 3: Email Limits**
- Gmail: 500 emails/day limit
- Check your email provider's sending limits

## Security Best Practices

### 1. Use App Passwords
For Gmail and similar services, always use App Passwords instead of your main password.

### 2. Environment Variables
Never commit `.env` file to version control. It's already in `.gitignore`.

### 3. Secure Passwords
Use strong, unique passwords for your SMTP account.

### 4. Dedicated Email Account
Consider using a dedicated email account for sending proposals:
- `proposals@yourdomain.com`
- `noreply@yourdomain.com`
- `crm@yourdomain.com`

### 5. Monitor Usage
Keep track of emails sent to stay within provider limits.

## Advanced Configuration

### Custom Email Templates
Edit `backend/src/templates/proposalEmail.js` to customize:
- Colors and styling
- Layout and structure
- Additional sections
- Branding elements

### Email Tracking
To track when emails are opened, you can:
1. Add tracking pixels
2. Use email service APIs (SendGrid, Mailgun)
3. Implement webhook handlers

### Attachments
To add PDF attachments:
1. Install PDF generation library (e.g., `pdfkit`, `puppeteer`)
2. Generate PDF from proposal data
3. Add to `mailOptions.attachments` in email config

## Support

If you encounter issues:
1. Check server logs for detailed error messages
2. Verify all environment variables are set correctly
3. Test SMTP connection with a simple script
4. Consult your email provider's SMTP documentation

## Example: Complete Gmail Setup

1. **Enable 2-Factor Authentication**
   - Go to https://myaccount.google.com/security
   - Enable 2-Step Verification

2. **Create App Password**
   - Go to https://myaccount.google.com/apppasswords
   - Select "Mail" and "Other (Custom name)"
   - Name it "Solopreneur CRM"
   - Copy the 16-character password

3. **Update .env**
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=xxxx xxxx xxxx xxxx  # Your app password
   SMTP_FROM_NAME=Your Company Name
   SMTP_FROM_EMAIL=your-email@gmail.com
   ```

4. **Restart Backend**
   ```bash
   cd backend
   npm start
   ```

5. **Test**
   - Send a proposal
   - Check logs for success message
   - Verify email received

---

**Ready to send professional proposals via email!** 🚀
