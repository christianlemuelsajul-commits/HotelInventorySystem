SET @idx_created_exists := (
    SELECT COUNT(1)
    FROM information_schema.statistics
    WHERE table_schema = DATABASE()
      AND table_name = 'audit_events'
      AND index_name = 'idx_audit_events_created_at'
);
SET @idx_created_sql := IF(
    @idx_created_exists = 0,
    'CREATE INDEX idx_audit_events_created_at ON audit_events (created_at)',
    'SELECT 1'
);
PREPARE stmt FROM @idx_created_sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @idx_action_created_exists := (
    SELECT COUNT(1)
    FROM information_schema.statistics
    WHERE table_schema = DATABASE()
      AND table_name = 'audit_events'
      AND index_name = 'idx_audit_events_action_created_at'
);
SET @idx_action_created_sql := IF(
    @idx_action_created_exists = 0,
    'CREATE INDEX idx_audit_events_action_created_at ON audit_events (action, created_at)',
    'SELECT 1'
);
PREPARE stmt FROM @idx_action_created_sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
