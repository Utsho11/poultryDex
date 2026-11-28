-- =====================================================================
-- PoultryDex Database ERD Schema
-- Compatible with Lucidchart ERD Import, PostgreSQL, MySQL DDL
-- Updated: Separate feed_categories, divided expenses, removed reminders
-- =====================================================================

-- 1. FARMS (Tenants)
CREATE TABLE farms (
    id VARCHAR(36) PRIMARY KEY,
    owner_id VARCHAR(36),
    name VARCHAR(255) NOT NULL,
    animal_type VARCHAR(50) NOT NULL DEFAULT 'poultry', -- poultry, layer, broiler
    location VARCHAR(255),
    plan VARCHAR(50) NOT NULL DEFAULT 'free',          -- free, pro
    timezone VARCHAR(100) DEFAULT 'UTC',
    date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. USERS
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    farm_id VARCHAR(36),
    active_farm_id VARCHAR(36),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(50),
    role VARCHAR(50) NOT NULL DEFAULT 'worker',        -- owner, manager, worker
    is_active BOOLEAN DEFAULT TRUE,
    fcm_tokens TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_farm FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE SET NULL,
    CONSTRAINT fk_users_active_farm FOREIGN KEY (active_farm_id) REFERENCES farms(id) ON DELETE SET NULL
);

-- Circular FK for owner of farm
ALTER TABLE farms ADD CONSTRAINT fk_farms_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL;

-- 3. BATCHES (Flocks)
CREATE TABLE batches (
    id VARCHAR(36) PRIMARY KEY,
    farm_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    breed VARCHAR(100) NOT NULL,
    type VARCHAR(50) DEFAULT 'layer',                  -- layer, broiler
    shed VARCHAR(100),
    start_date DATE NOT NULL,
    initial_count INT NOT NULL DEFAULT 0,
    current_count INT NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'active',      -- active, closed
    last_log_date DATE,
    closed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_batches_farm FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE
);

-- 4. BATCH_WORKERS (Assigned workers per flock)
CREATE TABLE batch_workers (
    id VARCHAR(36) PRIMARY KEY,
    farm_id VARCHAR(36) NOT NULL,
    batch_id VARCHAR(36) NOT NULL,
    worker_id VARCHAR(36) NOT NULL,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_batch_workers_farm FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE,
    CONSTRAINT fk_batch_workers_batch FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE CASCADE,
    CONSTRAINT fk_batch_workers_worker FOREIGN KEY (worker_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 5. DAILY_LOGS (Daily operational logs)
CREATE TABLE daily_logs (
    id VARCHAR(36) PRIMARY KEY,
    farm_id VARCHAR(36) NOT NULL,
    batch_id VARCHAR(36) NOT NULL,
    entry_id VARCHAR(100),
    date DATE NOT NULL,
    egg_count INT NOT NULL DEFAULT 0,
    broken_egg_count INT NOT NULL DEFAULT 0,
    dead_count INT NOT NULL DEFAULT 0,
    feed_given_kg DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    water_given_liters DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    recorded_by VARCHAR(36) NOT NULL,
    recorded_by_name VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_daily_logs_farm FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE,
    CONSTRAINT fk_daily_logs_batch FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE CASCADE,
    CONSTRAINT fk_daily_logs_user FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE RESTRICT
);

-- 6. MEDICINE_DOSES (Sub-items for daily logs)
CREATE TABLE medicine_doses (
    id VARCHAR(36) PRIMARY KEY,
    daily_log_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    dose VARCHAR(100) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    CONSTRAINT fk_medicine_doses_log FOREIGN KEY (daily_log_id) REFERENCES daily_logs(id) ON DELETE CASCADE
);

-- 7. HEALTH_RECORDS (Vaccination & medical interventions)
CREATE TABLE health_records (
    id VARCHAR(36) PRIMARY KEY,
    farm_id VARCHAR(36) NOT NULL,
    batch_id VARCHAR(36) NOT NULL,
    date DATE NOT NULL,
    type VARCHAR(50) NOT NULL,                         -- checkup, vaccination, injection, treatment
    description TEXT NOT NULL,
    medicine_used VARCHAR(255),
    performed_by VARCHAR(255) NOT NULL,
    cost DECIMAL(10, 2) DEFAULT 0.00,
    attachment_urls TEXT,
    created_by VARCHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_health_farm FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE,
    CONSTRAINT fk_health_batch FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE CASCADE,
    CONSTRAINT fk_health_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT
);

-- 8. FEED_CATEGORIES (Managed by Farm Owner)
CREATE TABLE feed_categories (
    id VARCHAR(36) PRIMARY KEY,
    farm_id VARCHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,                        -- Starter, Grower, Finisher, Layer 1, etc.
    description TEXT,
    created_by VARCHAR(36) NOT NULL,                   -- Farm owner/manager who created this
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_feed_categories_farm FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE,
    CONSTRAINT fk_feed_categories_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT
);

-- 9. FEED_EXPENSES (Feed purchase tracking with mandatory feed type selection)
CREATE TABLE feed_expenses (
    id VARCHAR(36) PRIMARY KEY,
    farm_id VARCHAR(36) NOT NULL,
    batch_id VARCHAR(36),
    feed_category_id VARCHAR(36) NOT NULL,             -- Mandatory feed type/category selection
    amount DECIMAL(12, 2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'BDT',
    feed_bags DECIMAL(10, 2),
    feed_kg DECIMAL(10, 2),
    cost_per_bag DECIMAL(10, 2),
    date DATE NOT NULL,
    note TEXT,
    receipt_url VARCHAR(500),
    recorded_by VARCHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_feed_expenses_farm FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE,
    CONSTRAINT fk_feed_expenses_batch FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE SET NULL,
    CONSTRAINT fk_feed_expenses_category FOREIGN KEY (feed_category_id) REFERENCES feed_categories(id) ON DELETE RESTRICT,
    CONSTRAINT fk_feed_expenses_creator FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE RESTRICT
);

-- 10. OTHER_EXPENSES (Non-feed operational costs)
CREATE TABLE other_expenses (
    id VARCHAR(36) PRIMARY KEY,
    farm_id VARCHAR(36) NOT NULL,
    batch_id VARCHAR(36),
    worker_id VARCHAR(36),
    category VARCHAR(50) NOT NULL,                     -- medicine, labor, utility, equipment, maintenance, other
    amount DECIMAL(12, 2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'BDT',
    date DATE NOT NULL,
    note TEXT,
    receipt_url VARCHAR(500),
    recorded_by VARCHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_other_expenses_farm FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE,
    CONSTRAINT fk_other_expenses_batch FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE SET NULL,
    CONSTRAINT fk_other_expenses_worker FOREIGN KEY (worker_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_other_expenses_creator FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE RESTRICT
);

-- 11. FEED_STOCKS (Inventory linked to owner-defined feed categories)
CREATE TABLE feed_stocks (
    id VARCHAR(36) PRIMARY KEY,
    farm_id VARCHAR(36) NOT NULL,
    feed_category_id VARCHAR(36) NOT NULL,             -- Refers to feed_categories
    bag_price DECIMAL(10, 2) NOT NULL,
    bags DECIMAL(10, 2) NOT NULL,
    total_kg DECIMAL(10, 2) NOT NULL,
    total_cost DECIMAL(12, 2) NOT NULL,
    date DATE NOT NULL,
    note TEXT,
    recorded_by VARCHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_feed_stocks_farm FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE,
    CONSTRAINT fk_feed_stocks_category FOREIGN KEY (feed_category_id) REFERENCES feed_categories(id) ON DELETE RESTRICT,
    CONSTRAINT fk_feed_stocks_creator FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE RESTRICT
);

-- 12. CUSTOMERS (Customers & due tracking)
CREATE TABLE customers (
    id VARCHAR(36) PRIMARY KEY,
    farm_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    address TEXT,
    total_due DECIMAL(12, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_customers_farm FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE
);

-- 13. SALES (Invoice headers)
CREATE TABLE sales (
    id VARCHAR(36) PRIMARY KEY,
    farm_id VARCHAR(36) NOT NULL,
    batch_id VARCHAR(36),
    customer_id VARCHAR(36),
    customer_name VARCHAR(255),
    customer_phone VARCHAR(50),
    date DATE NOT NULL,
    total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    amount_paid DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    amount_due DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(50) NOT NULL DEFAULT 'due',         -- paid, partial, due
    notes TEXT,
    recorded_by VARCHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sales_farm FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE,
    CONSTRAINT fk_sales_batch FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE SET NULL,
    CONSTRAINT fk_sales_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
    CONSTRAINT fk_sales_creator FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE RESTRICT
);

-- 14. SALE_ITEMS (Line items for each sale)
CREATE TABLE sale_items (
    id VARCHAR(36) PRIMARY KEY,
    sale_id VARCHAR(36) NOT NULL,
    type VARCHAR(50) NOT NULL,                         -- egg, chicken
    quantity INT NOT NULL,
    crates INT,
    loose_eggs INT,
    bird_count INT,
    weight_kg DECIMAL(10, 2),
    unit VARCHAR(50) NOT NULL,                         -- piece, tray, kg, bird
    unit_price DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(12, 2) NOT NULL,
    CONSTRAINT fk_sale_items_sale FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE
);

-- 15. PAYMENTS (Transactions & due collection)
CREATE TABLE payments (
    id VARCHAR(36) PRIMARY KEY,
    farm_id VARCHAR(36) NOT NULL,
    customer_id VARCHAR(36) NOT NULL,
    customer_name VARCHAR(255),
    customer_phone VARCHAR(50),
    sale_id VARCHAR(36),
    amount DECIMAL(12, 2) NOT NULL,
    date DATE NOT NULL,
    method VARCHAR(50) DEFAULT 'cash',                 -- cash, bkash, bank, other
    notes TEXT,
    recorded_by VARCHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_farm FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE,
    CONSTRAINT fk_payments_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    CONSTRAINT fk_payments_sale FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL,
    CONSTRAINT fk_payments_creator FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE RESTRICT
);

-- =====================================================================
-- PERFORMANCE INDEXES
-- =====================================================================
CREATE INDEX idx_users_farm_id ON users(farm_id);
CREATE INDEX idx_batches_farm_status ON batches(farm_id, status);
CREATE INDEX idx_daily_logs_lookup ON daily_logs(farm_id, batch_id, date);
CREATE INDEX idx_feed_categories_farm ON feed_categories(farm_id);
CREATE INDEX idx_feed_expenses_lookup ON feed_expenses(farm_id, feed_category_id, date);
CREATE INDEX idx_other_expenses_lookup ON other_expenses(farm_id, category, date);
CREATE INDEX idx_feed_stocks_lookup ON feed_stocks(farm_id, feed_category_id, date);
CREATE INDEX idx_sales_farm_date ON sales(farm_id, date);
CREATE INDEX idx_payments_customer ON payments(customer_id, date);
