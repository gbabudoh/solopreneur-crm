# Proposals & Negotiation Feature

## Overview
Complete proposal management system integrated into the Solopreneur CRM, allowing users to create, send, track, and manage proposals throughout the sales cycle.

## Features Implemented

### 1. Proposal Creation
- **Full Form Interface**: Create proposals with all necessary details
  - Client and Deal selection (auto-populates client when deal is selected)
  - Title and description
  - Value in GBP (with automatic cents conversion)
  - Valid until date
  - Deliverables section
  - Terms & conditions
  - Payment terms
- **Validation**: Required fields enforced (client, deal, title)
- **User-Friendly**: Clean, modal-based interface with gradient headers

### 2. Proposal Editing
- Edit existing proposals (draft and sent status)
- Pre-filled form with current proposal data
- Same comprehensive fields as creation
- Real-time updates

### 3. Proposal Status Workflow
Proposals move through a clear lifecycle:
1. **Draft** - Initial creation, can be edited
2. **Sent** - Sent to client, can still be edited
3. **Viewed** - Client has viewed the proposal
4. **Accepted** - Client accepted (automatically moves deal to negotiation stage)
5. **Rejected** - Client rejected (with optional reason)

### 4. Proposal Actions
- **Send**: Mark proposal as sent to client
- **Accept**: Accept the proposal (moves deal to negotiation)
- **Reject**: Reject with optional reason for feedback
- **Edit**: Modify draft or sent proposals
- **Duplicate**: Create a copy of existing proposal
- **Delete**: Remove proposal (with confirmation dialog)
- **View Details**: Full proposal view in modal

### 5. Proposal List View
- **Grid Layout**: Card-based display with key information
- **Status Badges**: Color-coded status indicators with icons
- **Quick Actions**: Inline buttons for common operations
- **Filtering**: Filter by status (all, draft, sent, viewed, accepted, rejected)
- **Count Badges**: Show number of proposals in each status

### 6. Analytics Dashboard
Four key metrics displayed at the top:
- **Total Value**: Sum of all proposal values
- **Sent**: Count of sent/viewed proposals
- **Accepted**: Count of accepted proposals
- **Win Rate**: Percentage of accepted vs. total decided proposals

### 7. Deal Integration
- **Proposals Section**: Added to deal detail page
- **Quick Access**: View all proposals for a specific deal
- **Status Display**: See proposal status at a glance
- **Create Link**: Easy navigation to create new proposals

### 8. Data Management
- **Auto-populate**: Client auto-fills when deal is selected
- **Currency Formatting**: Proper GBP display throughout
- **Date Formatting**: Consistent date display
- **Validation**: Prevents invalid data entry

### 9. User Experience
- **Toast Notifications**: Success/error feedback for all actions
- **Loading States**: Disabled buttons during operations
- **Confirmation Dialogs**: Prevent accidental deletions
- **Responsive Design**: Works on all screen sizes
- **Empty States**: Helpful messages when no proposals exist

## Technical Implementation

### Backend
- **Database Table**: `proposals` with comprehensive fields
- **API Routes**: Full CRUD + status management
  - GET /api/proposals - List with filters
  - GET /api/proposals/:id - Get single proposal
  - POST /api/proposals - Create new
  - PUT /api/proposals/:id - Update
  - PATCH /api/proposals/:id/send - Send proposal
  - PATCH /api/proposals/:id/viewed - Mark viewed
  - PATCH /api/proposals/:id/accept - Accept (updates deal stage)
  - PATCH /api/proposals/:id/reject - Reject with reason
  - DELETE /api/proposals/:id - Delete
- **Deal Integration**: Accepting proposal moves deal to negotiation stage

### Frontend
- **ProposalsPage**: Main proposals management interface
- **TypeScript Types**: Full type safety with Proposal interface
- **React Query**: Efficient data fetching and caching
- **Form Management**: Controlled components with validation
- **Modal System**: Create, edit, view, reject, delete modals
- **Navigation**: Added to main sidebar menu

### Database Schema
```sql
CREATE TABLE proposals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deal_id INTEGER NOT NULL,
  client_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  value_cents INTEGER DEFAULT 0,
  currency TEXT DEFAULT 'GBP',
  status TEXT DEFAULT 'draft',
  valid_until TEXT,
  terms TEXT,
  deliverables TEXT,
  payment_terms TEXT,
  sent_at TEXT,
  viewed_at TEXT,
  accepted_at TEXT,
  rejected_at TEXT,
  rejection_reason TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE CASCADE,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
)
```

## Usage Guide

### Creating a Proposal
1. Navigate to Proposals page
2. Click "New Proposal" button
3. Select client and deal (or deal first to auto-populate client)
4. Enter proposal title (required)
5. Fill in description, value, and validity date
6. Add deliverables, terms, and payment terms
7. Click "Create Proposal"

### Sending a Proposal
1. Find the proposal in draft status
2. Click the Send icon (paper plane)
3. Proposal status changes to "Sent"

### Accepting a Proposal
1. Find the sent proposal
2. Click the Accept icon (check circle)
3. Proposal marked as accepted
4. Associated deal automatically moves to negotiation stage

### Rejecting a Proposal
1. Find the sent proposal
2. Click the Reject icon (X circle)
3. Optionally enter rejection reason
4. Click "Reject Proposal"

### Editing a Proposal
1. Click the Edit icon on draft or sent proposals
2. Modify any fields
3. Click "Update Proposal"

### Duplicating a Proposal
1. Click the Copy icon on any proposal
2. Create modal opens with pre-filled data
3. Modify as needed and create

### Viewing Proposal Details
1. Click "View Details" button on any proposal card
2. See full proposal information in modal
3. Review all sections: description, deliverables, terms, payment terms

## Benefits

### For Solopreneurs
- **Professional Appearance**: Create polished proposals quickly
- **Time Savings**: Reuse proposals via duplication
- **Better Tracking**: Know exactly where each proposal stands
- **Improved Follow-up**: See which proposals need attention
- **Win Rate Insights**: Understand proposal success rate

### For Sales Process
- **Clear Workflow**: Defined stages from draft to acceptance
- **Deal Integration**: Proposals automatically update deal stages
- **Feedback Loop**: Rejection reasons help improve future proposals
- **Value Tracking**: See total value of proposals in pipeline

### For Client Management
- **Client Context**: All proposals linked to clients and deals
- **History**: Complete proposal history per client
- **Quick Access**: View proposals from deal detail page

## Future Enhancements
- Proposal templates for common services
- PDF generation and download
- Email integration to send proposals directly
- E-signature integration
- Proposal versioning
- Expiration notifications
- Proposal analytics (average time to acceptance, etc.)
- Custom branding and styling
- Proposal comments and collaboration

## API Endpoints Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/proposals | List all proposals with filters |
| GET | /api/proposals/:id | Get single proposal details |
| POST | /api/proposals | Create new proposal |
| PUT | /api/proposals/:id | Update proposal |
| PATCH | /api/proposals/:id/send | Mark proposal as sent |
| PATCH | /api/proposals/:id/viewed | Mark proposal as viewed |
| PATCH | /api/proposals/:id/accept | Accept proposal |
| PATCH | /api/proposals/:id/reject | Reject proposal |
| DELETE | /api/proposals/:id | Delete proposal |

## Status Flow Diagram

```
Draft → Sent → Viewed → Accepted ✓
                    ↓
                 Rejected ✗
```

## Conclusion

The Proposals & Negotiation feature provides a complete solution for managing the proposal lifecycle within the CRM. It integrates seamlessly with existing deals and clients, provides clear status tracking, and offers powerful analytics to help solopreneurs improve their proposal success rate.
