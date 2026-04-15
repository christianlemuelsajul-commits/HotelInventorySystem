-- Cleanup script for performance seed data
-- Removes data inserted by seed_performance_data.sql
--
-- Usage:
-- 1) Connect to inventory_system_db
-- 2) Run this file

DELETE FROM stock_transactions
WHERE note IN ('Perf seed IN transaction', 'Perf seed OUT transaction')
   OR item_id IN (
       SELECT id FROM inventory_items WHERE sku LIKE 'PERF-%'
   );

DELETE FROM inventory_items
WHERE sku LIKE 'PERF-%';
