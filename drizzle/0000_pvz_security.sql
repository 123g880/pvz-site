CREATE TABLE pvz_leads (
  id TEXT PRIMARY KEY NOT NULL,
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sent','failed','claimed')),
  claimed_by TEXT,
  messages TEXT NOT NULL DEFAULT '[]'
);
--> statement-breakpoint
CREATE INDEX pvz_leads_created ON pvz_leads(created_at);
--> statement-breakpoint
CREATE TABLE pvz_subscriptions (
  manager_id TEXT PRIMARY KEY NOT NULL,
  enabled INTEGER NOT NULL CHECK(enabled IN (0,1))
);
--> statement-breakpoint
CREATE TABLE pvz_rate_limits (
  key TEXT PRIMARY KEY NOT NULL,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX pvz_limits_expiry ON pvz_rate_limits(expires_at);
