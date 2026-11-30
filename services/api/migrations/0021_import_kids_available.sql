ALTER TABLE import_jobs ADD COLUMN kids_allowed INTEGER NOT NULL DEFAULT 0 CHECK(kids_allowed IN (0,1));
