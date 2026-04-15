-- Performance seed data for MySQL 8+
-- Generates 1200 inventory items across multiple categories
-- and 2 transactions per item (IN + OUT).
--
-- Usage:
-- 1) Make sure you are connected to inventory_system_db.
-- 2) Run this file in MySQL Workbench / CLI.
-- 3) Optional: uncomment cleanup section first.

-- Optional cleanup (uncomment if you want to regenerate from scratch)
-- DELETE FROM stock_transactions WHERE note LIKE 'Perf seed %';
-- DELETE FROM inventory_items WHERE sku LIKE 'PERF-%';

SET @seed_items := 1200;

WITH RECURSIVE seq AS (
    SELECT 1 AS n
    UNION ALL
    SELECT n + 1
    FROM seq
    WHERE n < @seed_items
)
INSERT INTO inventory_items
(
    sku,
    name,
    description,
    category,
    supplier,
    quantity_on_hand,
    reorder_level,
    unit_price,
    created_at,
    updated_at
)
SELECT
    CONCAT('PERF-', LPAD(n, 5, '0')) AS sku,
    CONCAT(
        ELT((n % 15) + 1,
            'Housekeeping', 'Minibar', 'Kitchen', 'Laundry', 'Front Desk',
            'Maintenance', 'Spa', 'Restaurant', 'Bar', 'Room Service',
            'Events', 'Pool', 'Security', 'IT', 'Office Supplies'
        ),
        ' Item ',
        n
    ) AS name,
    CONCAT('Performance dataset item #', n) AS description,
    ELT((n % 15) + 1,
        'Housekeeping', 'Minibar', 'Kitchen', 'Laundry', 'Front Desk',
        'Maintenance', 'Spa', 'Restaurant', 'Bar', 'Room Service',
        'Events', 'Pool', 'Security', 'IT', 'Office Supplies'
    ) AS category,
    ELT((n % 8) + 1,
        'Atlas Supply Co.',
        'Blue Harbor Traders',
        'Metro Vendor Group',
        'Peakline Goods',
        'Suncrest Logistics',
        'PrimeNest Supplies',
        'Nova Procurement',
        'Evergreen Partners'
    ) AS supplier,
    10 + (n % 180) AS quantity_on_hand,
    8 + (n % 25) AS reorder_level,
    ROUND(5 + (n % 250) + ((n % 97) / 100), 2) AS unit_price,
    NOW(),
    NOW()
FROM seq
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    description = VALUES(description),
    category = VALUES(category),
    supplier = VALUES(supplier),
    quantity_on_hand = VALUES(quantity_on_hand),
    reorder_level = VALUES(reorder_level),
    unit_price = VALUES(unit_price),
    updated_at = NOW();

INSERT INTO stock_transactions (item_id, type, quantity, note, performed_at)
SELECT
    i.id,
    'IN',
    5 + (i.id % 20),
    'Perf seed IN transaction',
    NOW()
FROM inventory_items i
WHERE i.sku LIKE 'PERF-%'
  AND NOT EXISTS (
      SELECT 1
      FROM stock_transactions s
      WHERE s.item_id = i.id
        AND s.note = 'Perf seed IN transaction'
  );

INSERT INTO stock_transactions (item_id, type, quantity, note, performed_at)
SELECT
    i.id,
    'OUT',
    1 + (i.id % 7),
    'Perf seed OUT transaction',
    NOW()
FROM inventory_items i
WHERE i.sku LIKE 'PERF-%'
  AND NOT EXISTS (
      SELECT 1
      FROM stock_transactions s
      WHERE s.item_id = i.id
        AND s.note = 'Perf seed OUT transaction'
  );
