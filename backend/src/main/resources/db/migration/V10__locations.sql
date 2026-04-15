CREATE TABLE IF NOT EXISTS locations (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    active BIT(1) NOT NULL,
    CONSTRAINT uk_locations_name UNIQUE (name)
);

INSERT INTO locations (name, active)
SELECT * FROM (
    SELECT 'Main Store' AS name, 1 AS active
    UNION ALL SELECT 'Receiving', 1
    UNION ALL SELECT 'Linen Room', 1
    UNION ALL SELECT 'Kitchen Dry', 1
    UNION ALL SELECT 'Kitchen Chill', 1
    UNION ALL SELECT 'Kitchen Frozen', 1
    UNION ALL SELECT 'Bar Store', 1
    UNION ALL SELECT 'Maintenance Cage', 1
    UNION ALL SELECT 'Floor Closets', 1
    UNION ALL SELECT 'Minibar Store', 1
) seed
WHERE NOT EXISTS (SELECT 1 FROM locations);

