CREATE TABLE IF NOT EXISTS SCHEMA_META (
    meta_id INT PRIMARY KEY,
    initialized_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS BRANCH (
    branch_id INT PRIMARY KEY,
    address VARCHAR(255) NOT NULL,
    phone VARCHAR(30),
    name VARCHAR(100) NOT NULL,
    open_hour TIME,
    close_hour TIME
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TABLE_ENTITY (
    branch_id INT NOT NULL,
    table_id INT NOT NULL,
    capacity INT NOT NULL DEFAULT 4,
    PRIMARY KEY (branch_id, table_id),
    FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS STAFF (
    user_id INT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    hire_date DATE,
    iban VARCHAR(34),
    branch_id INT,
    FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS OWNER (
    user_id INT PRIMARY KEY,
    owner_percentage DECIMAL(5, 2) DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES STAFF(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS EMPLOYEE (
    user_id INT PRIMARY KEY,
    shift VARCHAR(50),
    role VARCHAR(50),
    max_weekly_hours INT,
    hourly_rate DECIMAL(10, 2),
    FOREIGN KEY (user_id) REFERENCES STAFF(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS EMPLOYEE_SHIFT (
    shift_id INT PRIMARY KEY,
    user_id INT NOT NULL,
    day_of_week VARCHAR(10) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES EMPLOYEE(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS EMPLOYEE_NOTIFICATION (
    notification_id INT PRIMARY KEY,
    user_id INT NOT NULL,
    notification_type VARCHAR(30) NOT NULL,
    title VARCHAR(100) NOT NULL,
    message VARCHAR(500) NOT NULL,
    priority VARCHAR(10) NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES EMPLOYEE(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS LOYALITY_TIER (
    tier_id INT PRIMARY KEY,
    tier_name VARCHAR(50) NOT NULL,
    min_points INT DEFAULT 0,
    priority_access BOOLEAN DEFAULT FALSE,
    discount_rate DECIMAL(5, 2) DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS CUSTOMER (
    user_id INT PRIMARY KEY,
    match_id INT,
    tournament_id INT,
    loyality_point INT DEFAULT 0,
    tier_id INT,
    FOREIGN KEY (user_id) REFERENCES STAFF(user_id) ON DELETE CASCADE,
    FOREIGN KEY (tier_id) REFERENCES LOYALITY_TIER(tier_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS LOYALITY_TRANSACTION (
    user_id INT NOT NULL,
    transaction_id INT NOT NULL,
    transaction_name VARCHAR(100) NOT NULL,
    point_change INT NOT NULL,
    reason VARCHAR(255),
    PRIMARY KEY (user_id, transaction_id),
    UNIQUE KEY uniq_loyality_transaction_id (transaction_id),
    FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS REWARD (
    reward_id INT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    cost INT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TRANSACTION_GENERATE_REWARD (
    reward_id INT NOT NULL,
    transaction_id INT NOT NULL,
    date DATE,
    PRIMARY KEY (reward_id, transaction_id),
    FOREIGN KEY (reward_id) REFERENCES REWARD(reward_id) ON DELETE CASCADE,
    FOREIGN KEY (transaction_id) REFERENCES LOYALITY_TRANSACTION(transaction_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS GAME (
    game_id INT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    genre VARCHAR(50),
    player_count_range VARCHAR(30),
    avg_play_time INT,
    description VARCHAR(1000),
    complexity_rate DECIMAL(4, 2)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS GAME_RATING (
    game_id INT NOT NULL,
    user_id INT NOT NULL,
    rating DECIMAL(4, 2) NOT NULL,
    comment VARCHAR(500),
    rated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (game_id, user_id),
    FOREIGN KEY (game_id) REFERENCES GAME(game_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS RETAIL_COPY (
    game_id INT PRIMARY KEY,
    price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (game_id) REFERENCES GAME(game_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS BUY_GAME (
    user_id INT NOT NULL,
    game_id INT NOT NULL,
    date DATE NOT NULL,
    PRIMARY KEY (user_id, game_id, date),
    FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id) ON DELETE CASCADE,
    FOREIGN KEY (game_id) REFERENCES RETAIL_COPY(game_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS GAME_COPY (
    game_id INT NOT NULL,
    copy_id INT NOT NULL,
    `condition` VARCHAR(50),
    is_available BOOLEAN DEFAULT TRUE,
    branch_id INT NOT NULL,
    PRIMARY KEY (game_id, copy_id),
    FOREIGN KEY (game_id) REFERENCES GAME(game_id) ON DELETE CASCADE,
    FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TOURNAMENT (
    tournament_id INT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    format VARCHAR(50),
    max_participant INT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    start_time TIME DEFAULT '18:00:00',
    end_time TIME DEFAULT '21:00:00',
    entry_fee DECIMAL(10, 2) DEFAULT 0,
    open_to_registration BOOLEAN DEFAULT TRUE,
    branch_id INT NOT NULL,
    game_id INT NULL,
    prize_summary VARCHAR(255),
    required_tier_id INT NULL,
    status VARCHAR(30) DEFAULT 'open',
    created_by INT NULL,
    FOREIGN KEY (branch_id) REFERENCES BRANCH(branch_id),
    FOREIGN KEY (game_id) REFERENCES GAME(game_id) ON DELETE SET NULL,
    FOREIGN KEY (required_tier_id) REFERENCES LOYALITY_TIER(tier_id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES OWNER(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TOURNAMENT_REGISTRATION (
    registration_id INT PRIMARY KEY,
    tournament_id INT NOT NULL,
    user_id INT NOT NULL,
    registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    payment_status VARCHAR(30) DEFAULT 'pending',
    paid_fee DECIMAL(10, 2) DEFAULT 0,
    registration_status VARCHAR(30) DEFAULT 'registered',
    UNIQUE KEY uniq_tournament_registration (tournament_id, user_id),
    FOREIGN KEY (tournament_id) REFERENCES TOURNAMENT(tournament_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TOURNAMENT_MATCH (
    tournament_id INT NOT NULL,
    match_id INT NOT NULL,
    user_id INT,
    player_two_id INT,
    winner_user_id INT,
    score VARCHAR(100),
    status VARCHAR(50),
    round_number INT,
    is_tie BOOLEAN DEFAULT FALSE,
    next_match_id INT,
    branch_id INT NULL,
    table_id INT NULL,
    scheduled_date DATE NULL,
    start_time TIME NULL,
    end_time TIME NULL,
    seed_order INT NULL,
    is_bye BOOLEAN DEFAULT FALSE,
    source_match_one_id INT NULL,
    source_match_two_id INT NULL,
    PRIMARY KEY (tournament_id, match_id),
    UNIQUE KEY uniq_tournament_match_alt (match_id, tournament_id),
    FOREIGN KEY (tournament_id) REFERENCES TOURNAMENT(tournament_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id) ON DELETE SET NULL,
    FOREIGN KEY (player_two_id) REFERENCES CUSTOMER(user_id) ON DELETE SET NULL,
    FOREIGN KEY (winner_user_id) REFERENCES CUSTOMER(user_id) ON DELETE SET NULL,
    FOREIGN KEY (branch_id, table_id) REFERENCES TABLE_ENTITY(branch_id, table_id) ON DELETE SET NULL,
    FOREIGN KEY (tournament_id, next_match_id) REFERENCES TOURNAMENT_MATCH(tournament_id, match_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TOURNAMENT_RESULT (
    tournament_id INT NOT NULL,
    result_id INT NOT NULL,
    prize VARCHAR(100),
    loyality_point INT DEFAULT 0,
    PRIMARY KEY (tournament_id, result_id),
    FOREIGN KEY (tournament_id) REFERENCES TOURNAMENT(tournament_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TOURNAMENT_STANDING (
    tournament_id INT NOT NULL,
    user_id INT NOT NULL,
    wins INT DEFAULT 0,
    losses INT DEFAULT 0,
    points INT DEFAULT 0,
    rank_position INT NULL,
    prize_awarded VARCHAR(255),
    PRIMARY KEY (tournament_id, user_id),
    FOREIGN KEY (tournament_id) REFERENCES TOURNAMENT(tournament_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS CUSTOMER_TOURNAMENT_RESULT (
    user_id INT NOT NULL,
    tournament_id INT NOT NULL,
    result_id INT NOT NULL,
    PRIMARY KEY (user_id, tournament_id, result_id),
    FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id) ON DELETE CASCADE,
    FOREIGN KEY (tournament_id, result_id) REFERENCES TOURNAMENT_RESULT(tournament_id, result_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS SESSION (
    session_id INT PRIMARY KEY,
    food_beverage_fee DECIMAL(10, 2) DEFAULT 0,
    damage_fee DECIMAL(10, 2) DEFAULT 0,
    table_fee DECIMAL(10, 2) DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS SESSION_STATUS (
    session_id INT PRIMARY KEY,
    status VARCHAR(20) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES SESSION(session_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS TIME_SLOT (
    start_hour TIME NOT NULL,
    end_hour TIME NOT NULL,
    date DATE NOT NULL,
    branch_id INT NOT NULL,
    table_id INT NOT NULL,
    user_id INT NOT NULL,
    number_of_people INT NOT NULL,
    PRIMARY KEY (start_hour, end_hour, date, branch_id, table_id),
    FOREIGN KEY (branch_id, table_id) REFERENCES TABLE_ENTITY(branch_id, table_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS SESSION_BOOK_SLOT (
    start_hour TIME NOT NULL,
    end_hour TIME NOT NULL,
    date DATE NOT NULL,
    branch_id INT NOT NULL,
    table_id INT NOT NULL,
    session_id INT NOT NULL,
    PRIMARY KEY (start_hour, end_hour, date, branch_id, table_id, session_id),
    FOREIGN KEY (start_hour, end_hour, date, branch_id, table_id)
        REFERENCES TIME_SLOT(start_hour, end_hour, date, branch_id, table_id) ON DELETE CASCADE,
    FOREIGN KEY (session_id) REFERENCES SESSION(session_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS SESSION_USE_COPY (
    session_id INT NOT NULL,
    game_id INT NOT NULL,
    copy_id INT NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT TRUE,
    reserved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    released_at TIMESTAMP NULL DEFAULT NULL,
    PRIMARY KEY (session_id, game_id, copy_id),
    FOREIGN KEY (session_id) REFERENCES SESSION(session_id) ON DELETE CASCADE,
    FOREIGN KEY (game_id, copy_id) REFERENCES GAME_COPY(game_id, copy_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS GAME_CREATE_INCIDENT (
    game_id INT NOT NULL,
    copy_id INT NOT NULL,
    session_id INT NOT NULL,
    description VARCHAR(255) NOT NULL,
    fee DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (game_id, copy_id, session_id),
    FOREIGN KEY (game_id, copy_id) REFERENCES GAME_COPY(game_id, copy_id) ON DELETE CASCADE,
    FOREIGN KEY (session_id) REFERENCES SESSION(session_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS NUTRITION (
    item_id INT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    description VARCHAR(255),
    is_available BOOLEAN DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS FOOD (
    item_id INT PRIMARY KEY,
    category VARCHAR(50),
    is_vegan BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (item_id) REFERENCES NUTRITION(item_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS BEVERAGE (
    item_id INT PRIMARY KEY,
    temperature VARCHAR(20),
    size VARCHAR(20),
    FOREIGN KEY (item_id) REFERENCES NUTRITION(item_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ORDER_ENTITY (
    order_id INT PRIMARY KEY,
    user_id INT NOT NULL,
    order_status VARCHAR(50),
    total_price DECIMAL(10, 2) DEFAULT 0,
    timestamp DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES CUSTOMER(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ORDER_NUTRITION (
    order_id INT NOT NULL,
    item_id INT NOT NULL,
    quantity INT NOT NULL,
    PRIMARY KEY (order_id, item_id),
    FOREIGN KEY (order_id) REFERENCES ORDER_ENTITY(order_id) ON DELETE CASCADE,
    FOREIGN KEY (item_id) REFERENCES NUTRITION(item_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS STAFF_INVITATIONS (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) NOT NULL,
    role ENUM('admin', 'employee') NOT NULL,
    token VARCHAR(255) NOT NULL UNIQUE,
    expires_at DATETIME,
    accepted BOOLEAN DEFAULT FALSE
) ENGINE=InnoDB;

CREATE VIEW vw_available_game_copies AS
SELECT
    gc.game_id,
    gc.copy_id,
    gc.branch_id,
    g.name AS game_name,
    g.genre,
    g.player_count_range,
    g.avg_play_time,
    g.complexity_rate,
    gc.`condition`,
    gc.is_available
FROM GAME_COPY gc
JOIN GAME g ON g.game_id = gc.game_id
WHERE gc.is_available = TRUE;

CREATE VIEW vw_available_menu_items AS
SELECT
    n.item_id,
    n.name,
    n.price,
    n.description,
    n.is_available,
    CASE
        WHEN f.item_id IS NOT NULL THEN 'food'
        WHEN b.item_id IS NOT NULL THEN 'beverage'
        ELSE 'unknown'
    END AS item_type,
    f.category,
    f.is_vegan,
    b.temperature,
    b.size
FROM NUTRITION n
LEFT JOIN FOOD f ON f.item_id = n.item_id
LEFT JOIN BEVERAGE b ON b.item_id = n.item_id
WHERE n.is_available = TRUE;

DELIMITER $$

CREATE TRIGGER trg_order_nutrition_after_insert
AFTER INSERT ON ORDER_NUTRITION
FOR EACH ROW
BEGIN
    UPDATE ORDER_ENTITY oe
    SET oe.total_price = (
        SELECT COALESCE(SUM(onr.quantity * n.price), 0)
        FROM ORDER_NUTRITION onr
        JOIN NUTRITION n ON n.item_id = onr.item_id
        WHERE onr.order_id = NEW.order_id
    )
    WHERE oe.order_id = NEW.order_id;
END$$

CREATE TRIGGER trg_order_nutrition_after_update
AFTER UPDATE ON ORDER_NUTRITION
FOR EACH ROW
BEGIN
    UPDATE ORDER_ENTITY oe
    SET oe.total_price = (
        SELECT COALESCE(SUM(onr.quantity * n.price), 0)
        FROM ORDER_NUTRITION onr
        JOIN NUTRITION n ON n.item_id = onr.item_id
        WHERE onr.order_id = NEW.order_id
    )
    WHERE oe.order_id = NEW.order_id;
END$$

CREATE TRIGGER trg_order_nutrition_after_delete
AFTER DELETE ON ORDER_NUTRITION
FOR EACH ROW
BEGIN
    UPDATE ORDER_ENTITY oe
    SET oe.total_price = (
        SELECT COALESCE(SUM(onr.quantity * n.price), 0)
        FROM ORDER_NUTRITION onr
        JOIN NUTRITION n ON n.item_id = onr.item_id
        WHERE onr.order_id = OLD.order_id
    )
    WHERE oe.order_id = OLD.order_id;
END$$

DELIMITER ;

ALTER TABLE TOURNAMENT
ADD CONSTRAINT chk_tournament_validity
CHECK (
    start_date < end_date
    AND max_participant > 1
    AND entry_fee >= 0
);

ALTER TABLE CUSTOMER
ADD CONSTRAINT fk_customer_match
FOREIGN KEY (match_id, tournament_id)
REFERENCES TOURNAMENT_MATCH(match_id, tournament_id);

INSERT INTO SCHEMA_META (meta_id) VALUES (1);
