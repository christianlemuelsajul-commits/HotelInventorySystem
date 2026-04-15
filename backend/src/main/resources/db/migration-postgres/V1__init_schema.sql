-- Postgres schema init for Render deployment.

CREATE TABLE IF NOT EXISTS app_users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(80) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    created_at TIMESTAMP NOT NULL,
    CONSTRAINT uk_app_users_username UNIQUE (username)
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id BIGSERIAL PRIMARY KEY,
    token VARCHAR(500) NOT NULL,
    user_id BIGINT NOT NULL REFERENCES app_users (id),
    expires_at TIMESTAMP NOT NULL,
    revoked BOOLEAN NOT NULL,
    CONSTRAINT uk_refresh_tokens_token UNIQUE (token)
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires_at ON refresh_tokens (expires_at);

CREATE TABLE IF NOT EXISTS audit_events (
    id BIGSERIAL PRIMARY KEY,
    action VARCHAR(80) NOT NULL,
    actor VARCHAR(80) NOT NULL,
    details VARCHAR(600) NOT NULL,
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_events_created_at ON audit_events (created_at);
CREATE INDEX IF NOT EXISTS idx_audit_events_action_created_at ON audit_events (action, created_at);

CREATE TABLE IF NOT EXISTS inventory_items (
    id BIGSERIAL PRIMARY KEY,
    sku VARCHAR(50) NOT NULL,
    name VARCHAR(200) NOT NULL,
    description VARCHAR(500),
    image_url TEXT,
    category VARCHAR(100),
    department VARCHAR(40) NOT NULL DEFAULT 'HOUSEKEEPING',
    supplier VARCHAR(120),
    unit VARCHAR(40),
    quantity_on_hand INT NOT NULL,
    reorder_level INT NOT NULL,
    unit_price NUMERIC(12,2) NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    CONSTRAINT uk_inventory_items_sku UNIQUE (sku)
);

CREATE TABLE IF NOT EXISTS locations (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    active BOOLEAN NOT NULL,
    CONSTRAINT uk_locations_name UNIQUE (name)
);

INSERT INTO locations (name, active)
SELECT * FROM (
    VALUES
      ('Main Store', true),
      ('Receiving', true),
      ('Linen Room', true),
      ('Kitchen Dry', true),
      ('Kitchen Chill', true),
      ('Kitchen Frozen', true),
      ('Bar Store', true),
      ('Maintenance Cage', true),
      ('Floor Closets', true),
      ('Minibar Store', true)
) seed(name, active)
WHERE NOT EXISTS (SELECT 1 FROM locations);

CREATE TABLE IF NOT EXISTS stock_balances (
    id BIGSERIAL PRIMARY KEY,
    item_id BIGINT NOT NULL REFERENCES inventory_items (id),
    location_id BIGINT NOT NULL REFERENCES locations (id),
    quantity INT NOT NULL,
    CONSTRAINT uk_stock_balances_item_location UNIQUE (item_id, location_id)
);

CREATE INDEX IF NOT EXISTS idx_stock_balances_item_id ON stock_balances (item_id);
CREATE INDEX IF NOT EXISTS idx_stock_balances_location_id ON stock_balances (location_id);

-- Backfill stock balances into Main Store for existing items (safe no-op on empty DB).
INSERT INTO stock_balances (item_id, location_id, quantity)
SELECT i.id, l.id, i.quantity_on_hand
FROM inventory_items i
JOIN locations l ON l.name = 'Main Store'
WHERE NOT EXISTS (
    SELECT 1 FROM stock_balances b WHERE b.item_id = i.id AND b.location_id = l.id
);

CREATE TABLE IF NOT EXISTS stock_transactions (
    id BIGSERIAL PRIMARY KEY,
    item_id BIGINT NOT NULL REFERENCES inventory_items (id),
    type VARCHAR(20) NOT NULL,
    quantity INT NOT NULL,
    note VARCHAR(300),
    reference VARCHAR(120),
    from_location_id BIGINT REFERENCES locations (id),
    to_location_id BIGINT REFERENCES locations (id),
    performed_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_stock_transactions_item_id_performed_at ON stock_transactions (item_id, performed_at);
CREATE INDEX IF NOT EXISTS idx_stock_transactions_performed_at ON stock_transactions (performed_at);
CREATE INDEX IF NOT EXISTS idx_stock_transactions_from_location_id ON stock_transactions (from_location_id);
CREATE INDEX IF NOT EXISTS idx_stock_transactions_to_location_id ON stock_transactions (to_location_id);

