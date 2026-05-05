CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE staff (
    user_id INT PRIMARY KEY,
    hire_date DATE NOT NULL,
    iban VARCHAR(34),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE customers (
    user_id INT PRIMARY KEY,
    loyalty_points INT DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE admins (
    user_id INT PRIMARY KEY,
    owner_percentage DECIMAL(5,2),
    FOREIGN KEY (user_id) REFERENCES staff(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE employees (
    user_id INT PRIMARY KEY,
    shift VARCHAR(50),
    role VARCHAR(50),
    max_weekly_hours INT,
    hourly_rate DECIMAL(10,2),
    FOREIGN KEY (user_id) REFERENCES staff(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE staff_invitations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) NOT NULL,
    role ENUM('admin','employee') NOT NULL,
    token VARCHAR(255) NOT NULL UNIQUE,
    expires_at DATETIME,
    accepted BOOLEAN DEFAULT FALSE
);

-- 1. Insert User
INSERT INTO users (username, full_name, email, password) 
VALUES ('admin_user', 'System Admin', 'admin@proejct.com', 'secure_hash');
SET @last_id = LAST_INSERT_ID();

-- 2. Link to Staff
INSERT INTO staff (user_id, hire_date, iban) 
VALUES (@last_id, CURDATE(), 'GB0011223344');

-- 3. Link to Admin
INSERT INTO admins (user_id, owner_percentage) 
VALUES (@last_id, 10.00);

-- 4. Create a Customer
INSERT INTO users (username, full_name, email, password) 
VALUES ('cust_1', 'Jane Customer', 'jane@gmail.com', 'password_hash');
SET @cust_id = LAST_INSERT_ID();

INSERT INTO customers (user_id, loyalty_points) 
VALUES (@cust_id, 150);