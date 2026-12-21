CREATE TABLE IF NOT EXISTS invitations (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  mode TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS invitations_expires ON invitations(expires);
CREATE INDEX IF NOT EXISTS invitations_owner ON invitations(owner, expires);

CREATE TABLE IF NOT EXISTS replies (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  invitation TEXT NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
  result_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  UNIQUE(invitation, result_id)
);
