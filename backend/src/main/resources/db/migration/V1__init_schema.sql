CREATE TABLE IF NOT EXISTS tasks (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    description VARCHAR(500),
    completed BIT(1) NOT NULL
);

CREATE TABLE IF NOT EXISTS inventory_items (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    sku VARCHAR(50) NOT NULL,
    name VARCHAR(200) NOT NULL,
    description VARCHAR(500),
    category VARCHAR(100),
    supplier VARCHAR(120),
    quantity_on_hand INT NOT NULL,
    reorder_level INT NOT NULL,
    unit_price DECIMAL(12,2) NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    CONSTRAINT uk_inventory_items_sku UNIQUE (sku)
);

CREATE TABLE IF NOT EXISTS stock_transactions (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    item_id BIGINT NOT NULL,
    type VARCHAR(20) NOT NULL,
    quantity INT NOT NULL,
    note VARCHAR(300),
    performed_at TIMESTAMP NOT NULL,
    CONSTRAINT fk_stock_transactions_item FOREIGN KEY (item_id) REFERENCES inventory_items (id),
    INDEX idx_stock_transactions_item_id_performed_at (item_id, performed_at),
    INDEX idx_stock_transactions_performed_at (performed_at)
);
