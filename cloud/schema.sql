-- NO ROAD BACK - the leaderboard's database (Cloudflare D1). Apply with:
--   npx wrangler d1 execute nrb-scores --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS scores (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  device  TEXT    NOT NULL,              -- a random id the game keeps on the player's device; never sent back out
  name    TEXT    NOT NULL,
  leagues REAL    NOT NULL,
  roads   INTEGER NOT NULL,
  lords   INTEGER NOT NULL,
  secs    INTEGER NOT NULL,              -- how long the march took, in game seconds
  daily   TEXT,                          -- the Daily Road's date (YYYY-MM-DD), or NULL for an ordinary march
  seed    INTEGER NOT NULL,
  ver     INTEGER NOT NULL,
  fx      TEXT    NOT NULL,              -- the effects display at the end, as JSON
  at      INTEGER NOT NULL               -- when it was posted (ms)
);
CREATE INDEX IF NOT EXISTS scores_all   ON scores (leagues DESC);
CREATE INDEX IF NOT EXISTS scores_dev   ON scores (device, leagues DESC);
CREATE UNIQUE INDEX IF NOT EXISTS scores_daily ON scores (daily, device) WHERE daily IS NOT NULL;   -- one Daily Road per device per day
CREATE INDEX IF NOT EXISTS scores_day   ON scores (daily, leagues DESC);
-- posts per address (hashed), for the rate limit
CREATE TABLE IF NOT EXISTS hits (ip TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS hits_ip ON hits (ip, at);
