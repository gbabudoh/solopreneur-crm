# 🚨 CRITICAL: Fix User Data Isolation Issue

## The Problem
**Godwin Babudoh's data is showing up in Amaebi Babs' account!**

This happens because existing data in the database was created BEFORE the user_id columns were properly enforced. The data exists but has NULL user_id values.

## The Solution
Run the migration script to assign user_id to all existing data.

---

## Step 1: Check Current Data

First, let's see what users exist and what data needs fixing:

```bash
cd backend
node migrate-data.js
```

This will show you:
- How many users exist
- How much data is missing user_id values
- What needs to be fixed

---

## Step 2: Fix the Data

### Option A: Single User (Automatic)
If there's only ONE user in the system, the script will automatically assign all data to that user:

```bash
node migrate-data.js
```

### Option B: Multiple Users (Manual Assignment)
If you have multiple users (like Godwin and Amaebi), you need to decide who owns the existing data.

**First, find the user IDs:**
```bash
# In your database tool or run this query:
SELECT id, name, email FROM users;
```

**Then assign data to the correct user:**
```bash
# Assign all orphaned data to user ID 1 (Godwin)
node migrate-data.js --user=1

# OR assign to user ID 2 (Amaebi)
node migrate-data.js --user=2
```

---

## Step 3: Verify the Fix

After running the migration:

1. **Restart your backend server**
   ```bash
   npm run dev
   ```

2. **Log in as each user** and verify:
   - Godwin can ONLY see Godwin's data
   - Amaebi can ONLY see Amaebi's data
   - NO cross-user data leakage

---

## What the Migration Does

The script updates these tables:
- ✅ `clients` - Assigns user_id to all clients
- ✅ `deals` - Assigns user_id to all deals
- ✅ `tasks` - Assigns user_id to all tasks
- ✅ `notes` - Assigns user_id to all notes
- ✅ `activities` - Assigns user_id to all activities
- ✅ `proposals` - Assigns user_id to all proposals

---

## Important Notes

1. **Backup First** (Optional but recommended):
   ```bash
   # Copy your database file
   cp data/crm.sqlite data/crm.sqlite.backup
   ```

2. **Run Once**: This migration only needs to run ONCE to fix existing data.

3. **New Data**: All NEW data created after the code fixes will automatically have the correct user_id.

4. **Cannot Undo**: Once you assign data to a user, you'll need to manually reassign it if you made a mistake.

---

## Quick Fix (Most Common Case)

If Godwin was the first user and should own all the existing data:

```bash
cd backend
node migrate-data.js --user=1
```

Then restart the server and test!

---

## Need Help?

If you're unsure which user should own the data:
1. Check who created the data originally
2. Assign it to that user's ID
3. The other user will start with a clean slate

**Remember**: After this fix, each user will be completely isolated and can only see their own data!
