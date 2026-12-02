// COUNT and INSERT execute as one SQLite statement, including under concurrent D1 requests.
export const RESERVE_RATE_SQL = `INSERT INTO submission_limits (id, fingerprint, created_at)
  SELECT ?, ?, ?
  WHERE (SELECT COUNT(*) FROM submission_limits
    WHERE fingerprint = ? AND datetime(created_at) >= datetime(?)) < ?
  RETURNING id`;
