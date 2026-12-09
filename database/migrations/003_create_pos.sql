-- Create the product catalog, POS transactions, and void-PIN settings for Sprint 2.

CREATE TABLE products (
  id                    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name                  VARCHAR(255) NOT NULL,
  generic_name          VARCHAR(255) DEFAULT NULL,
  brand_name            VARCHAR(255) DEFAULT NULL,
  category              VARCHAR(100) NOT NULL,
  unit                  VARCHAR(50) NOT NULL,
  selling_price         DECIMAL(12, 2) NOT NULL,
  available_stock       INT UNSIGNED NOT NULL DEFAULT 0,
  requires_prescription BOOLEAN NOT NULL DEFAULT FALSE,
  is_controlled         BOOLEAN NOT NULL DEFAULT FALSE,
  is_bnpc               BOOLEAN NOT NULL DEFAULT FALSE,
  is_medicine           BOOLEAN NOT NULL DEFAULT TRUE,
  barcode               VARCHAR(100) DEFAULT NULL,
  status                ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_barcode (barcode),
  INDEX idx_products_status (status),
  INDEX idx_products_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE transactions (
  id                      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  transaction_number      VARCHAR(50) NOT NULL,
  cashier_id              INT UNSIGNED NOT NULL,
  subtotal                DECIMAL(12, 2) NOT NULL,
  tax_amount              DECIMAL(12, 2) NOT NULL,
  discount_type           ENUM('none', 'senior', 'pwd') NOT NULL DEFAULT 'none',
  discount_id_number      VARCHAR(100) DEFAULT NULL,
  purchase_booklet_number VARCHAR(100) DEFAULT NULL,
  discount_amount         DECIMAL(12, 2) NOT NULL DEFAULT 0,
  grand_total             DECIMAL(12, 2) NOT NULL,
  received_amount         DECIMAL(12, 2) NOT NULL,
  change_amount           DECIMAL(12, 2) NOT NULL,
  customer_name           VARCHAR(255) DEFAULT NULL,
  prescription_presented  BOOLEAN NOT NULL DEFAULT FALSE,
  status                  ENUM('COMPLETED', 'VOID') NOT NULL DEFAULT 'COMPLETED',
  created_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_transactions_number (transaction_number),
  CONSTRAINT fk_transactions_cashier_id FOREIGN KEY (cashier_id) REFERENCES users (id),
  INDEX idx_transactions_created_at (created_at),
  INDEX idx_transactions_status (status),
  INDEX idx_transactions_cashier_id (cashier_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE transaction_items (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  transaction_id INT UNSIGNED NOT NULL,
  product_id     INT UNSIGNED NOT NULL,
  name           VARCHAR(255) NOT NULL,
  quantity       INT UNSIGNED NOT NULL,
  unit_price     DECIMAL(12, 2) NOT NULL,
  subtotal       DECIMAL(12, 2) NOT NULL,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_transaction_items_transaction_id FOREIGN KEY (transaction_id)
    REFERENCES transactions (id) ON DELETE CASCADE,
  CONSTRAINT fk_transaction_items_product_id FOREIGN KEY (product_id) REFERENCES products (id),
  INDEX idx_transaction_items_transaction_id (transaction_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE settings (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  setting_key   VARCHAR(100) NOT NULL,
  setting_value VARCHAR(255) DEFAULT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_settings_key (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO settings (setting_key, setting_value)
VALUES ('void_pin_required', 'false');
