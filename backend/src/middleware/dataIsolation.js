// Helper functions for data isolation
// Ensures users can only access their own data

export function addUserFilter(whereClause, params, userId) {
  const userFilter = whereClause.includes('WHERE') 
    ? ' AND user_id = ?' 
    : ' WHERE user_id = ?';
  
  return {
    whereClause: whereClause + userFilter,
    params: [...params, userId]
  };
}

export function getUserId(req) {
  return req.user?.id;
}

export function ensureUserOwnership(db, table, id, userId) {
  const record = db.prepare(`SELECT id FROM ${table} WHERE id = ? AND user_id = ?`).get(id, userId);
  return !!record;
}
