# Quick Email Setup - 5 Minutes

## Step 1: Add to `.env` file (backend/.env)

```env
# Email Configuration
SMTP_HOST=mail.yourdomain.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@yourdomain.com
SMTP_PASS=your-password
SMTP_FROM_NAME=Your Company Name
SMTP_FROM_EMAIL=proposals@yourdomain.com
```

## Step 2: Get Your SMTP Details

### Option A: Your Domain Email (cPanel/Plesk)
1. Login to your hosting control panel
2. Go to Email Accounts
3. Find SMTP settings (usually in email client setup)
4. Copy: Host, Port, Username, Password

### Option B: Gmail
1. Enable 2FA: https://myaccount.google.com/security
2. Create App Password: https://myaccount.google.com/apppasswords
3. Use these settings:
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-16-char-app-password
   ```

### Option C: Microsoft 365
```
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_USER=your-email@yourdomain.com
SMTP_PASS=your-password
```

## Step 3: Restart Backend
```bash
cd backend
npm start
```

## Step 4: Test
1. Go to Proposals page
2. Create a proposal
3. Make sure client has email address
4. Click "Send" button
5. ✅ Email sent!

## Common Ports
- **587** - TLS (Recommended) - Set `SMTP_SECURE=false`
- **465** - SSL - Set `SMTP_SECURE=true`
- **25** - Unencrypted (Not recommended)

## Troubleshooting
- ❌ "Failed to send email" → Check username/password
- ❌ "Client email not found" → Add email to client profile
- ❌ Email not received → Check spam folder

## What Gets Sent
✅ Professional HTML email with:
- Proposal title and details
- Total value highlighted
- Deliverables, terms, payment terms
- Your company branding
- Mobile-responsive design

---

**That's it! Your CRM now sends professional proposal emails.** 📧
