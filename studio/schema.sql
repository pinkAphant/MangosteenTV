CREATE TABLE IF NOT EXISTS designs (
 id TEXT PRIMARY KEY, created TEXT NOT NULL, parent TEXT, prompt TEXT NOT NULL,
 direction TEXT NOT NULL, request TEXT NOT NULL, model TEXT NOT NULL,
 result TEXT, usage TEXT, issue TEXT, report TEXT,
 decision TEXT NOT NULL DEFAULT 'pending'
);
CREATE INDEX IF NOT EXISTS chronology ON designs(created);
CREATE TABLE IF NOT EXISTS frames (
 id TEXT NOT NULL, view TEXT NOT NULL, image TEXT NOT NULL, PRIMARY KEY(id,view)
);
CREATE TABLE IF NOT EXISTS reviews (
 id TEXT NOT NULL, at TEXT NOT NULL, decision TEXT NOT NULL, note TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS by_design ON reviews(id);
