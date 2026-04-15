CREATE TABLE IF NOT EXISTS stock_balances (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    item_id BIGINT NOT NULL,
    location_id BIGINT NOT NULL,
    quantity INT NOT NULL,
    CONSTRAINT fk_stock_balances_item FOREIGN KEY (item_id) REFERENCES inventory_items (id),
    CONSTRAINT fk_stock_balances_location FOREIGN KEY (location_id) REFERENCES locations (id),
    CONSTRAINT uk_stock_balances_item_location UNIQUE (item_id, location_id),
    INDEX idx_stock_balances_item_id (item_id),
    INDEX idx_stock_balances_location_id (location_id)
);

INSERT INTO stock_balances (item_id, location_id, quantity)
SELECT i.id, l.id, i.quantity_on_hand
FROM inventory_items i
JOIN locations l ON l.name = 'Main Store'
WHERE NOT EXISTS (
    SELECT 1 FROM stock_balances b WHERE b.item_id = i.id AND b.location_id = l.id
);

