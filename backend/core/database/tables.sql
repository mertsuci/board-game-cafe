CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS LOYALTY_TIER (
    tier_id INT PRIMARY KEY,
    tier_name VARCHAR(50) NOT NULL,
    min_points INT NOT NULL,
    priority_access BOOLEAN NOT NULL DEFAULT FALSE,
    discount_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS BRANCH (
    branch_id INT PRIMARY KEY,
    address VARCHAR(255) NOT NULL,
    phone VARCHAR(30),
    name VARCHAR(100) NOT NULL,
    open_time TIME NOT NULL,
    close_time TIME NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `USER` (
    user_id INT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(30),
    registration_date DATE NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS STAFF (
    user_id INT PRIMARY KEY,
    hire_date DATE NOT NULL,
    iban VARCHAR(34),
    branch_id INT,
    CONSTRAINT fk_staff_user FOREIGN KEY (user_id) REFERENCES `USER`(user_id),
    CONSTRAINT fk_staff_branch FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS CUSTOMER (
    user_id INT PRIMARY KEY,
    loyalty_point INT NOT NULL DEFAULT 0,
    tier_id INT,
    CONSTRAINT fk_customer_user FOREIGN KEY (user_id) REFERENCES `USER`(user_id),
    CONSTRAINT fk_customer_tier FOREIGN KEY (tier_id) REFERENCES LOYALTY_TIER(tier_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS OWNER (
    user_id INT PRIMARY KEY,
    owner_percentage DECIMAL(5,2) NOT NULL,
    CONSTRAINT fk_owner_staff FOREIGN KEY (user_id) REFERENCES STAFF(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS EMPLOYEE (
    user_id INT PRIMARY KEY,
    shift VARCHAR(40),
    role VARCHAR(60),
    max_weekly_hours INT,
    hourly_rate DECIMAL(10,2),
    CONSTRAINT fk_employee_staff FOREIGN KEY (user_id) REFERENCES STAFF(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TABLE_ENTITY (
    branch_id INT,
    table_id INT,
    PRIMARY KEY (branch_id, table_id),
    CONSTRAINT fk_table_branch FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TIME_SLOT (
    date DATE,
    start_hour TIME,
    end_hour TIME,
    PRIMARY KEY (date, start_hour, end_hour)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `SESSION` (
    session_id INT PRIMARY KEY,
    bill DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    food_drink_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    damage_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    table_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS GAME (
    game_id INT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    genre VARCHAR(60),
    player_count_range VARCHAR(30),
    avg_player_time INT,
    description TEXT,
    complexity_rate DECIMAL(3,2),
    avg_user_rate DECIMAL(3,2)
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

CREATE TABLE IF NOT EXISTS RETAIL_COPY (
    game_id INT PRIMARY KEY,
    price DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_retail_game FOREIGN KEY (game_id) REFERENCES GAME(game_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS LOYALTY_TRANSACTION (
    transaction_id INT PRIMARY KEY,
    transaction_name VARCHAR(100) NOT NULL,
    point_change INT NOT NULL,
    reason VARCHAR(255),
    customer_id INT NOT NULL,
    CONSTRAINT fk_loyalty_tx_customer FOREIGN KEY (customer_id) REFERENCES CUSTOMER(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS REWARD (
    reward_id INT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    cost INT NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ORDER_ENTITY (
    order_id INT PRIMARY KEY,
    order_status VARCHAR(40) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    `timestamp` DATETIME NOT NULL,
    customer_id INT NOT NULL,
    CONSTRAINT fk_order_customer FOREIGN KEY (customer_id) REFERENCES CUSTOMER(user_id)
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

CREATE TABLE IF NOT EXISTS TOURNAMENT (
    tournament_id INT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    `format` VARCHAR(50),
    max_participant INT,
    start_date DATE,
    end_date DATE,
    entry_fee DECIMAL(10,2),
    open_to_registration BOOLEAN NOT NULL DEFAULT TRUE,
    branch_id INT,
    CONSTRAINT fk_tournament_branch FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TOURNAMENT_MATCH (
    tournament_id INT,
    match_id INT,
    status VARCHAR(40),
    round_number INT,
    is_tie BOOLEAN NOT NULL DEFAULT FALSE,
    next_match_id INT,
    PRIMARY KEY (tournament_id, match_id),
    CONSTRAINT fk_match_tournament FOREIGN KEY (tournament_id) REFERENCES TOURNAMENT(tournament_id),
    CONSTRAINT fk_match_next FOREIGN KEY (tournament_id, next_match_id) REFERENCES TOURNAMENT_MATCH(tournament_id, match_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TOURNAMENT_RESULT (
    customer_id INT,
    result_id INT,
    tournament_id INT,
    prize VARCHAR(120),
    loyalty_point INT,
    PRIMARY KEY (customer_id, result_id),
    CONSTRAINT fk_result_customer FOREIGN KEY (customer_id) REFERENCES CUSTOMER(user_id),
    CONSTRAINT fk_result_tournament FOREIGN KEY (tournament_id) REFERENCES TOURNAMENT(tournament_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS WORKS_AT (
    user_id INT,
    branch_id INT,
    PRIMARY KEY (user_id, branch_id),
    CONSTRAINT fk_works_staff FOREIGN KEY (user_id) REFERENCES STAFF(user_id),
    CONSTRAINT fk_works_branch FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS HAS_TABLE_SLOT (
    branch_id INT,
    table_id INT,
    date DATE,
    start_hour TIME,
    end_hour TIME,
    PRIMARY KEY (branch_id, table_id, date, start_hour, end_hour),
    CONSTRAINT fk_slot_table FOREIGN KEY (branch_id, table_id) REFERENCES TABLE_ENTITY(branch_id, table_id),
    CONSTRAINT fk_slot_time FOREIGN KEY (date, start_hour, end_hour) REFERENCES TIME_SLOT(date, start_hour, end_hour)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS BOOKS_SESSION (
    session_id INT PRIMARY KEY,
    date DATE NOT NULL,
    start_hour TIME NOT NULL,
    end_hour TIME NOT NULL,
    CONSTRAINT fk_books_session FOREIGN KEY (session_id) REFERENCES `SESSION`(session_id),
    CONSTRAINT fk_books_time FOREIGN KEY (date, start_hour, end_hour) REFERENCES TIME_SLOT(date, start_hour, end_hour)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS RESERVE (
    customer_id INT,
    session_id INT,
    number_of_people INT NOT NULL,
    PRIMARY KEY (customer_id, session_id),
    CONSTRAINT chk_people_positive CHECK (number_of_people > 0),
    CONSTRAINT fk_reserve_customer FOREIGN KEY (customer_id) REFERENCES CUSTOMER(user_id),
    CONSTRAINT fk_reserve_session FOREIGN KEY (session_id) REFERENCES `SESSION`(session_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS USES (
    session_id INT,
    game_id INT,
    copy_id INT,
    PRIMARY KEY (session_id, game_id, copy_id),
    CONSTRAINT fk_uses_session FOREIGN KEY (session_id) REFERENCES `SESSION`(session_id),
    CONSTRAINT fk_uses_copy FOREIGN KEY (game_id, copy_id) REFERENCES GAME_COPY(game_id, copy_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS CREATE_INCIDENT (
    session_id INT,
    game_id INT,
    copy_id INT,
    description TEXT,
    fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    PRIMARY KEY (session_id, game_id, copy_id),
    CONSTRAINT fk_incident_session FOREIGN KEY (session_id) REFERENCES `SESSION`(session_id),
    CONSTRAINT fk_incident_copy FOREIGN KEY (game_id, copy_id) REFERENCES GAME_COPY(game_id, copy_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS CLAIM (
    customer_id INT,
    reward_id INT,
    PRIMARY KEY (customer_id, reward_id),
    CONSTRAINT fk_claim_customer FOREIGN KEY (customer_id) REFERENCES CUSTOMER(user_id),
    CONSTRAINT fk_claim_reward FOREIGN KEY (reward_id) REFERENCES REWARD(reward_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS GENERATE_REWARD_TRANSACTION (
    reward_id INT,
    transaction_id INT,
    date DATE,
    PRIMARY KEY (reward_id, transaction_id),
    CONSTRAINT fk_generate_reward FOREIGN KEY (reward_id) REFERENCES REWARD(reward_id),
    CONSTRAINT fk_generate_transaction FOREIGN KEY (transaction_id) REFERENCES LOYALTY_TRANSACTION(transaction_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS BUY (
    customer_id INT,
    game_id INT,
    PRIMARY KEY (customer_id, game_id),
    CONSTRAINT fk_buy_customer FOREIGN KEY (customer_id) REFERENCES CUSTOMER(user_id),
    CONSTRAINT fk_buy_game FOREIGN KEY (game_id) REFERENCES RETAIL_COPY(game_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS RATE (
    customer_id INT,
    game_id INT,
    score INT NOT NULL,
    comment TEXT,
    PRIMARY KEY (customer_id, game_id),
    CONSTRAINT chk_score_range CHECK (score BETWEEN 1 AND 10),
    CONSTRAINT fk_rate_customer FOREIGN KEY (customer_id) REFERENCES CUSTOMER(user_id),
    CONSTRAINT fk_rate_game FOREIGN KEY (game_id) REFERENCES GAME(game_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ORDER_ITEM (
    order_id INT,
    item_id INT,
    quantity INT NOT NULL,
    PRIMARY KEY (order_id, item_id),
    CONSTRAINT chk_quantity_positive CHECK (quantity > 0),
    CONSTRAINT fk_order_item_order FOREIGN KEY (order_id) REFERENCES ORDER_ENTITY(order_id),
    CONSTRAINT fk_order_item_nutrition FOREIGN KEY (item_id) REFERENCES NUTRITION(item_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ENROLL (
    customer_id INT,
    tournament_id INT,
    match_id INT,
    PRIMARY KEY (customer_id, tournament_id, match_id),
    CONSTRAINT fk_enroll_customer FOREIGN KEY (customer_id) REFERENCES CUSTOMER(user_id),
    CONSTRAINT fk_enroll_match FOREIGN KEY (tournament_id, match_id) REFERENCES TOURNAMENT_MATCH(tournament_id, match_id)
) ENGINE=InnoDB;