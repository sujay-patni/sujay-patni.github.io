CREATE TABLE IF NOT EXISTS appearance (
  id INTEGER PRIMARY KEY CHECK(id=1),
  design TEXT NOT NULL CHECK(design IN ('terminal', 'classic', 'personal'))
);
INSERT OR IGNORE INTO appearance (id, design) VALUES (1, 'terminal');
CREATE TABLE IF NOT EXISTS admin_session (
  id INTEGER PRIMARY KEY CHECK(id=1),
  digest TEXT NOT NULL,
  expires INTEGER NOT NULL
);
