# 🚨 QUICK FIX - User Data Isolation

## The Issue
Godwin's data is showing in Amaebi's account (and vice versa).

## The Fix (3 Commands)

```bash
# 1. Check the problem
cd backend
node check-data-status.js

# 2. Fix it (assign data to user ID 1 - usually the first user)
node migrate-data.js --user=1

# 3. Restart server
npm run dev
```

## Done!
- Each user now sees ONLY their own data
- Complete isolation achieved
- Security issue fixed

## Need Different User?
```bash
# Assign to user ID 2 instead
node migrate-data.js --user=2
```

## Verify It Works
1. Log in as Godwin → See only Godwin's data
2. Log in as Amaebi → See only Amaebi's data
3. ✅ No cross-user data visible

---

**Read `USER_ISOLATION_COMPLETE.md` for full details.**
