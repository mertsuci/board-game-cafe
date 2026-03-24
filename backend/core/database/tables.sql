SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS ORDER_NUTRITION;
DROP TABLE IF EXISTS FOOD;
DROP TABLE IF EXISTS BEVERAGE;
DROP TABLE IF EXISTS NUTRITION;
DROP TABLE IF EXISTS ORDER_ENTITY;
DROP TABLE IF EXISTS TOURNAMENT_HAS_RESULT;
DROP TABLE IF EXISTS COSTUMER_TOURNAMENT_RESULT;
DROP TABLE IF EXISTS TRANSACTION_GENERATE_REWARD;
DROP TABLE IF EXISTS LOYALITY_TRANSACTION;
DROP TABLE IF EXISTS REWARD;
DROP TABLE IF EXISTS GAME_CREATE_INCIDENT;
DROP TABLE IF EXISTS SESSION_USE_COPY;
DROP TABLE IF EXISTS SESSION_BOOK_SLOT;
DROP TABLE IF EXISTS TIME_SLOT;
DROP TABLE IF EXISTS SESSION;
DROP TABLE IF EXISTS GAME_COPY;
DROP TABLE IF EXISTS BUY_GAME;
DROP TABLE IF EXISTS RETAIL_COPY;
DROP TABLE IF EXISTS GAME;
DROP TABLE IF EXISTS CUSTOMER;
DROP TABLE IF EXISTS EMPLOYEE;
DROP TABLE IF EXISTS OWNER;
DROP TABLE IF EXISTS STAFF;
DROP TABLE IF EXISTS TOURNAMENT_MATCH;
DROP TABLE IF EXISTS TOURNAMENT;
DROP TABLE IF EXISTS LOYALITY_TIER;
DROP TABLE IF EXISTS TABLE_ENTITY;
DROP TABLE IF EXISTS BRANCH;

DROP TABLE IF EXISTS ORDER_ITEM;
DROP TABLE IF EXISTS ENROLL;
DROP TABLE IF EXISTS CREATE_INCIDENT;
DROP TABLE IF EXISTS USES;
DROP TABLE IF EXISTS RESERVE;
DROP TABLE IF EXISTS BOOKS_SESSION;
DROP TABLE IF EXISTS HAS_TABLE_SLOT;
DROP TABLE IF EXISTS WORKS_AT;
DROP TABLE IF EXISTS TOURNAMENT_RESULT;
DROP TABLE IF EXISTS LOYALTY_TRANSACTION;
DROP TABLE IF EXISTS LOYALTY_TIER;
DROP TABLE IF EXISTS BUY;
DROP TABLE IF EXISTS RATE;
DROP TABLE IF EXISTS GENERATE_REWARD_TRANSACTION;
DROP TABLE IF EXISTS CLAIM;
DROP TABLE IF EXISTS USER;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE IF NOT EXISTS BRANCH (
    branch_id INT PRIMARY KEY,
    address VARCHAR(255) NOT NULL,
    phone VARCHAR(30),
    name VARCHAR(100) NOT NULL,
    open_hour TIME NOT NULL,
    close_hour TIME NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TABLE_ENTITY (
    branch_id INT,
    table_id INT,
    PRIMARY KEY (branch_id, table_id),
    CONSTRAINT fk_table_branch FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS LOYALITY_TIER (
    tier_id INT PRIMARY KEY,
    tier_name VARCHAR(50) NOT NULL,
    min_points INT NOT NULL,
    priority_access BOOLEAN NOT NULL DEFAULT FALSE,
    discount_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TOURNAMENT (
    tournament_id INT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    `format` VARCHAR(60),
    max_participant INT,
    start_date DATE,
    end_date DATE,
    entry_fee DECIMAL(10,2),
    open_to_registration BOOLEAN DEFAULT TRUE,
    branch_id INT,
    CONSTRAINT fk_tournament_branch FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TOURNAMENT_MATCH (
    tournament_id INT,
    match_id INT,
    user_id INT,
    status VARCHAR(40),
    round_number INT,
    is_tie BOOLEAN DEFAULT FALSE,
    next_match_id INT,
    PRIMARY KEY (tournament_id, match_id),
    UNIQUE KEY uq_match_tournament_order (match_id, tournament_id),
    CONSTRAINT fk_match_tournament FOREIGN KEY (tournament_id) REFERENCES TOURNAMENT(tournament_id),
    CONSTRAINT fk_match_next FOREIGN KEY (tournament_id, next_match_id) REFERENCES TOURNAMENT_MATCH(tournament_id, match_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS STAFF (
    user_id INT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(30),
    registration_date DATE NOT NULL,
    hire_date DATE,
    iban VARCHAR(34),
    branch_id INT,
    CONSTRAINT fk_staff_branch FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS OWNER (
    user_id INT PRIMARY KEY,
    owner_percentage DECIMAL(5,2) NOT NULL,
    CONSTRAINT fk_owner_staff FOREIGN KEY (user_id) REFERENCES STAFF(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS EMPLOYEE (
    user_id INT PRIMARY KEY,
    shift VARCHAR(40),
    `role` VARCHAR(60),
    max_weekly_hours INT,
    hourly_rate DECIMAL(10,2),
    CONSTRAINT fk_employee_staff FOREIGN KEY (user_id) REFERENCES STAFF(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS CUSTOMER (
    user_id INT PRIMARY KEY,
    match_id INT,
    tournament_id INT,
    loyality_point INT NOT NULL DEFAULT 0,
    tier_id INT,
    CONSTRAINT fk_customer_tier FOREIGN KEY (tier_id) REFERENCES LOYALITY_TIER(tier_id),
    CONSTRAINT fk_customer_match FOREIGN KEY (match_id, tournament_id) REFERENCES TOURNAMENT_MATCH(match_id, tournament_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS GAME (
    game_id INT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    genre VARCHAR(60),
    player_count_range VARCHAR(30),
    avg_play_time INT,
    description TEXT,
    complexity_rate DECIMAL(3,2),
    avg_user_rate DECIMAL(3,2),
    user_id INT,
    score INT,
    comment TEXT,
    CONSTRAINT fk_game_customer FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS RETAIL_COPY (
    game_id INT PRIMARY KEY,
    price DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_retail_game FOREIGN KEY (game_id) REFERENCES GAME(game_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS BUY_GAME (
    user_id INT,
    game_id INT,
    `date` DATE,
    PRIMARY KEY (user_id, game_id, `date`),
    CONSTRAINT fk_buy_user FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id),
    CONSTRAINT fk_buy_game_retail_copy FOREIGN KEY (game_id) REFERENCES RETAIL_COPY(game_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS GAME_COPY (
    game_id INT,
    copy_id INT,
    `condition` VARCHAR(50),
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    branch_id INT,
    PRIMARY KEY (game_id, copy_id),
    CONSTRAINT fk_game_copy_game FOREIGN KEY (game_id) REFERENCES GAME(game_id),
    CONSTRAINT fk_game_copy_branch FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS SESSION (
    session_id INT PRIMARY KEY,
    food_beverage_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    damage_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    table_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TIME_SLOT (
    start_hour TIME,
    end_hour TIME,
    `date` DATE,
    branch_id INT,
    table_id INT,
    user_id INT,
    number_of_people INT,
    PRIMARY KEY (start_hour, end_hour, `date`, branch_id, table_id, user_id),
    KEY idx_time_slot_start_end_date (start_hour, end_hour, `date`),
    CONSTRAINT fk_time_slot_table FOREIGN KEY (branch_id, table_id) REFERENCES TABLE_ENTITY(branch_id, table_id),
    CONSTRAINT fk_time_slot_user FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS SESSION_BOOK_SLOT (
    start_hour TIME,
    end_hour TIME,
    `date` DATE,
    session_id INT,
    PRIMARY KEY (start_hour, end_hour, `date`, session_id),
    CONSTRAINT fk_book_slot_time FOREIGN KEY (start_hour, end_hour, `date`) REFERENCES TIME_SLOT(start_hour, end_hour, `date`),
    CONSTRAINT fk_book_slot_session FOREIGN KEY (session_id) REFERENCES SESSION(session_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS SESSION_USE_COPY (
    session_id INT,
    game_id INT,
    copy_id INT,
    PRIMARY KEY (session_id, game_id, copy_id),
    CONSTRAINT fk_use_copy_session FOREIGN KEY (session_id) REFERENCES SESSION(session_id),
    CONSTRAINT fk_use_copy_game FOREIGN KEY (game_id, copy_id) REFERENCES GAME_COPY(game_id, copy_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS GAME_CREATE_INCIDENT (
    game_id INT,
    copy_id INT,
    session_id INT,
    description TEXT,
    fee DECIMAL(10,2) DEFAULT 0.00,
    PRIMARY KEY (game_id, copy_id, session_id),
    CONSTRAINT fk_incident_game FOREIGN KEY (game_id, copy_id) REFERENCES GAME_COPY(game_id, copy_id),
    CONSTRAINT fk_incident_session FOREIGN KEY (session_id) REFERENCES SESSION(session_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS REWARD (
    reward_id INT PRIMARY KEY,
    user_id INT,
    name VARCHAR(100) NOT NULL,
    cost INT NOT NULL,
    CONSTRAINT fk_reward_user FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS LOYALITY_TRANSACTION (
    user_id INT,
    transaction_id INT,
    transaction_name VARCHAR(100) NOT NULL,
    point_change INT NOT NULL,
    reason VARCHAR(255),
    PRIMARY KEY (user_id, transaction_id),
    KEY idx_loyality_transaction_id (transaction_id),
    CONSTRAINT fk_loyality_tx_user FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TRANSACTION_GENERATE_REWARD (
    reward_id INT,
    transaction_id INT,
    `date` DATE,
    PRIMARY KEY (reward_id, transaction_id),
    CONSTRAINT fk_tx_reward FOREIGN KEY (reward_id) REFERENCES REWARD(reward_id),
    CONSTRAINT fk_tx_loyality FOREIGN KEY (transaction_id) REFERENCES LOYALITY_TRANSACTION(transaction_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS COSTUMER_TOURNAMENT_RESULT (
    user_id INT,
    result_id INT,
    prize VARCHAR(120),
    loyality_point INT,
    PRIMARY KEY (user_id, result_id),
    CONSTRAINT fk_result_user FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TOURNAMENT_HAS_RESULT (
    tournament_id INT,
    user_id INT,
    result_id INT,
    PRIMARY KEY (tournament_id, user_id, result_id),
    CONSTRAINT fk_tournament_has_result_result FOREIGN KEY (user_id, result_id) REFERENCES COSTUMER_TOURNAMENT_RESULT(user_id, result_id),
    CONSTRAINT fk_tournament_has_result_tournament FOREIGN KEY (tournament_id) REFERENCES TOURNAMENT(tournament_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ORDER_ENTITY (
    order_id INT PRIMARY KEY,
    user_id INT,
    order_status VARCHAR(40),
    total_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    `timestamp` DATETIME NOT NULL,
    CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS NUTRITION (
    item_id INT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    description TEXT,
    is_available BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS FOOD (
    item_id INT PRIMARY KEY,
    category VARCHAR(60),
    is_vegan BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_food_nutrition FOREIGN KEY (item_id) REFERENCES NUTRITION(item_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS BEVERAGE (
    item_id INT PRIMARY KEY,
    temperature VARCHAR(30),
    size VARCHAR(30),
    CONSTRAINT fk_beverage_nutrition FOREIGN KEY (item_id) REFERENCES NUTRITION(item_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ORDER_NUTRITION (
    order_id INT,
    item_id INT,
    quantity INT NOT NULL,
    PRIMARY KEY (order_id, item_id),
    CONSTRAINT chk_order_nutrition_quantity CHECK (quantity > 0),
    CONSTRAINT fk_order_nutrition_order FOREIGN KEY (order_id) REFERENCES ORDER_ENTITY(order_id),
    CONSTRAINT fk_order_nutrition_item FOREIGN KEY (item_id) REFERENCES NUTRITION(item_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS SCHEMA_META (
    version_tag VARCHAR(50) PRIMARY KEY,
    initialized_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO SCHEMA_META (version_tag)
SELECT 'master_md_v2'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM SCHEMA_META WHERE version_tag = 'master_md_v2'
);