# Multi-Tenant Data Isolation - Route Updates

## Changes Made:

### Database Schema ✓
- Added `user_id` column to: clients, deals, tasks, notes, activities, proposals
- Migrated existing data to first user
- Added foreign key constraints

### Routes to Update:

All routes need to:
1. Get `userId` from `req.user.id`
2. Add `user_id` to INSERT statements
3. Add `user_id` to WHERE clauses in SELECT
4. Add `user_id` to WHERE clauses in UPDATE
5. Add `user_id` to WHERE clauses in DELETE

### Pattern:

**Before:**
```javascript
const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
```

**After:**
```javascript
const userId = req.user.id;
const client = db.prepare('SELECT * FROM clients WHERE id = ? AND user_id = ?').get(id, userId);
```

This ensures User A cannot access User B's data.
