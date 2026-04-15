ALTER TABLE stock_transactions
  ADD COLUMN reference VARCHAR(120) NULL,
  ADD COLUMN from_location_id BIGINT NULL,
  ADD COLUMN to_location_id BIGINT NULL,
  ADD CONSTRAINT fk_stock_transactions_from_location FOREIGN KEY (from_location_id) REFERENCES locations (id),
  ADD CONSTRAINT fk_stock_transactions_to_location FOREIGN KEY (to_location_id) REFERENCES locations (id),
  ADD INDEX idx_stock_transactions_from_location_id (from_location_id),
  ADD INDEX idx_stock_transactions_to_location_id (to_location_id);

