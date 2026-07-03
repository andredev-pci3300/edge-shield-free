CREATE TABLE IF NOT EXISTS visits (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  request_id TEXT,
  ip_hash TEXT NOT NULL,
  country TEXT,
  colo TEXT,
  path TEXT NOT NULL,
  referer TEXT,
  user_agent TEXT,
  decision TEXT NOT NULL CHECK (decision IN ('offer', 'safe', 'challenge', 'api')),
  risk_score INTEGER NOT NULL,
  reasons TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_visits_created_at ON visits(created_at);
CREATE INDEX IF NOT EXISTS idx_visits_decision ON visits(decision);
CREATE INDEX IF NOT EXISTS idx_visits_ip_hash ON visits(ip_hash);

CREATE TABLE IF NOT EXISTS client_events (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  visit_id TEXT,
  ip_hash TEXT NOT NULL,
  event_type TEXT NOT NULL,
  dwell_ms INTEGER,
  payload TEXT,
  FOREIGN KEY (visit_id) REFERENCES visits(id)
);

CREATE INDEX IF NOT EXISTS idx_events_created_at ON client_events(created_at);
CREATE INDEX IF NOT EXISTS idx_events_ip_hash ON client_events(ip_hash);
