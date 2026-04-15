    CREATE TABLE IF NOT EXISTS audit_events (
        id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        action VARCHAR(80) NOT NULL,
        actor VARCHAR(80) NOT NULL,
        details VARCHAR(600) NOT NULL,
    created_at TIMESTAMP NOT NULL
    );
