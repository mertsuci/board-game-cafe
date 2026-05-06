import os

from django.db import connection
from django.conf import settings


def initialize_database():
    sql_path = os.path.join(settings.BASE_DIR, 'core', 'database', 'tables.sql')

    if not os.path.exists(sql_path):
        print(f"- SQL file not found at {sql_path}")
        return

    try:
        initialized = False
        with connection.cursor() as cursor:
            with open(sql_path, "r") as f:
                sql_script = f.read()
                statements = _split_sql_statements(sql_script)

                for statement in statements:
                    try:
                        cursor.execute(statement)
                        initialized = True
                    except Exception as error:
                        if not _should_ignore_statement_error(error):
                            raise

            _seed_default_data(cursor)

        if initialized:
            print("+ Database schema reconciled successfully.")
        else:
            print("+ Database schema already up to date.")
    except Exception as error:
        print(f"- Initialization Error: {error}")


def _split_sql_statements(sql_script):
    statements = []
    delimiter = ";"
    buffer = ""

    for line in sql_script.splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("--"):
            continue

        if stripped.upper().startswith("DELIMITER "):
            delimiter = stripped.split(" ", 1)[1]
            continue

        buffer += line + "\n"
        if buffer.strip().endswith(delimiter):
            statement = buffer.strip()[: -len(delimiter)].strip()
            if statement:
                statements.append(statement)
            buffer = ""

    if buffer.strip():
        statements.append(buffer.strip())

    return statements


def _should_ignore_statement_error(error):
    message = str(error).lower()
    ignorable_markers = [
        "already exists",
        "duplicate key name",
        "duplicate foreign key constraint name",
        "duplicate entry",
        "check constraint",
        "you do not have the super privilege",
        "binary logging is enabled",
        "unknown column 'meta_id'",
    ]
    return any(marker in message for marker in ignorable_markers)


def _seed_default_data(cursor):
    _ensure_table_entity_capacity(cursor)
    _ensure_session_use_copy_history(cursor)
    _ensure_tournament_extensions(cursor)

    cursor.execute("SELECT COUNT(*) FROM BRANCH")
    branch_count = cursor.fetchone()[0]
    if branch_count == 0:
        cursor.executemany(
            """
            INSERT INTO BRANCH (branch_id, address, phone, name, open_hour, close_hour)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            [
                (1, "Downtown District, Istanbul", "+90 212 000 0001", "Downtown", "10:00:00", "23:00:00"),
                (2, "Campus Avenue, Istanbul", "+90 212 000 0002", "Campus", "09:00:00", "22:00:00"),
            ],
        )

    cursor.execute("SELECT COUNT(*) FROM TABLE_ENTITY")
    table_count = cursor.fetchone()[0]
    if table_count == 0:
        table_rows = []
        capacity_pattern = {1: 2, 2: 2, 3: 4, 4: 4, 5: 6, 6: 8}
        for branch_id in [1, 2]:
            for table_id in range(1, 7):
                table_rows.append((branch_id, table_id, capacity_pattern.get(table_id, 4)))
        cursor.executemany(
            "INSERT INTO TABLE_ENTITY (branch_id, table_id, capacity) VALUES (%s, %s, %s)",
            table_rows,
        )
    else:
        capacity_pattern = {1: 2, 2: 2, 3: 4, 4: 4, 5: 6, 6: 8}
        for table_id, capacity in capacity_pattern.items():
            cursor.execute(
                "UPDATE TABLE_ENTITY SET capacity = %s WHERE table_id = %s AND (capacity IS NULL OR capacity = 4)",
                [capacity, table_id],
            )

    cursor.executemany(
        """
        INSERT IGNORE INTO GAME (game_id, name, genre, player_count_range, avg_play_time, description, complexity_rate)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        """,
        [
            (1, "Catan", "Strategy", "3-4", 90, "Trade, build, and expand across the island.", 2.5),
            (2, "Ticket to Ride", "Family", "2-5", 60, "Claim train routes and connect cities.", 1.9),
            (3, "Azul", "Abstract", "2-4", 45, "Draft colorful tiles and decorate your wall.", 2.0),
            (4, "Wingspan", "Engine Builder", "1-5", 70, "Build a thriving bird habitat.", 2.8),
            (5, "Carcassonne", "Tile Placement", "2-5", 45, "Build medieval landscapes with roads and cities.", 1.9),
            (6, "Splendor", "Engine Builder", "2-4", 35, "Collect gems and attract nobles.", 1.8),
            (7, "7 Wonders Duel", "Strategy", "2", 30, "Draft cards and build ancient civilizations head-to-head.", 2.2),
        ],
    )

    cursor.execute("SELECT COUNT(*) FROM LOYALITY_TIER")
    tier_count = cursor.fetchone()[0]
    if tier_count == 0:
        cursor.executemany(
            """
            INSERT INTO LOYALITY_TIER (tier_id, tier_name, min_points, priority_access, discount_rate)
            VALUES (%s, %s, %s, %s, %s)
            """,
            [
                (1, "Bronze", 0, False, 0),
                (2, "Silver", 250, False, 25),
                (3, "Gold", 750, True, 50),
            ],
        )
    else:
        cursor.execute("UPDATE LOYALITY_TIER SET discount_rate = 0 WHERE tier_name = 'Bronze'")
        cursor.execute("UPDATE LOYALITY_TIER SET discount_rate = 25 WHERE tier_name = 'Silver'")
        cursor.execute("UPDATE LOYALITY_TIER SET discount_rate = 50 WHERE tier_name = 'Gold'")

    cursor.execute("UPDATE CUSTOMER SET tier_id = 1 WHERE tier_id IS NULL")

    cursor.executemany(
        """
        INSERT IGNORE INTO GAME_COPY (game_id, copy_id, `condition`, is_available, branch_id)
        VALUES (%s, %s, %s, %s, %s)
        """,
        [
            (1, 1, "Excellent", True, 1),
            (1, 2, "Good", True, 2),
            (2, 1, "Excellent", True, 1),
            (2, 2, "Good", True, 2),
            (3, 1, "Excellent", True, 1),
            (4, 1, "Good", True, 2),
            (5, 1, "Excellent", True, 1),
            (6, 1, "Excellent", True, 2),
            (7, 1, "Excellent", True, 1),
        ],
    )

    cursor.execute("SELECT COUNT(*) FROM NUTRITION")
    nutrition_count = cursor.fetchone()[0]
    if nutrition_count == 0:
        cursor.executemany(
            """
            INSERT INTO NUTRITION (item_id, name, price, description, is_available)
            VALUES (%s, %s, %s, %s, %s)
            """,
            [
                (1, "Cappuccino", 120.00, "Freshly brewed espresso with milk foam.", True),
                (2, "Iced Tea", 80.00, "House iced tea served cold.", True),
                (3, "Cheeseburger", 220.00, "Cafe burger with fries.", True),
                (4, "Vegan Wrap", 180.00, "Vegetable wrap with hummus.", True),
                (5, "Brownie", 90.00, "Chocolate brownie slice.", True),
                (6, "Latte", 130.00, "Espresso with steamed milk.", True),
                (7, "Lemonade", 85.00, "Freshly squeezed homemade lemonade.", True),
                (8, "Chicken Caesar Salad", 200.00, "Classic caesar salad with grilled chicken.", True),
                (9, "Margherita Pizza", 250.00, "Classic cheese and tomato pizza.", True),
                (10, "Cheesecake", 110.00, "New York style cheesecake.", True),
            ],
        )
        cursor.executemany(
            "INSERT INTO BEVERAGE (item_id, temperature, size) VALUES (%s, %s, %s)",
            [
                (1, "hot", "medium"),
                (2, "cold", "large"),
                (6, "hot", "large"),
                (7, "cold", "medium"),
            ],
        )
        cursor.executemany(
            "INSERT INTO FOOD (item_id, category, is_vegan) VALUES (%s, %s, %s)",
            [
                (3, "main", False),
                (4, "main", True),
                (5, "dessert", False),
                (8, "salad", False),
                (9, "main", False),
                (10, "dessert", False),
            ],
        )

    # Seed Staff, Owner, Employee, and Customer data
    cursor.execute("SELECT COUNT(*) FROM STAFF")
    staff_count = cursor.fetchone()[0]
    if staff_count == 0:
        # Insert base STAFF records
        cursor.executemany(
            """
            INSERT INTO STAFF (user_id, full_name, email, password_hash, phone, hire_date, branch_id)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            [
                (1, "Admin Owner", "admin@boardgamecafe.com", "hashed_password_123", "+90 212 000 1001", "2024-01-01", 1),
                (2, "John Smith", "john@example.com", "hashed_password_456", "+90 212 000 1002", "2026-04-15", 1),
                (3, "Sarah Johnson", "sarah@example.com", "hashed_password_789", "+90 212 000 1003", "2026-04-20", 2),
                (4, "Mike Chen", "mike@example.com", "hashed_password_012", "+90 212 000 1004", "2026-03-10", 1),
                (5, "Emily Brown", "emily@example.com", "hashed_password_345", "+90 212 000 1005", "2026-03-15", 2),
                (6, "David Wilson", "david@example.com", "hashed_password_678", "+90 212 000 1006", "2026-04-22", 1),
                (7, "Emma Taylor", "emma@example.com", "hashed_password_901", "+90 212 000 1007", "2026-04-23", 2),
                (8, "James Anderson", "james@example.com", "hashed_password_234", "+90 212 000 1008", "2026-04-24", 1),
                (9, "Olivia Martinez", "olivia@example.com", "hashed_password_567", "+90 212 000 1009", "2026-04-25", 2),
                (10, "William Thomas", "william@example.com", "hashed_password_890", "+90 212 000 1010", "2026-04-26", 1),
            ],
        )
        
        # Insert OWNER record
        cursor.executemany(
            """
            INSERT INTO OWNER (user_id, owner_percentage)
            VALUES (%s, %s)
            """,
            [
                (1, 100.00),
            ],
        )
        
        # Insert EMPLOYEE records
        cursor.executemany(
            """
            INSERT INTO EMPLOYEE (user_id, shift, role, max_weekly_hours, hourly_rate)
            VALUES (%s, %s, %s, %s, %s)
            """,
            [
                (4, "morning", "barista", 40, 250.00),
                (5, "evening", "game_master", 35, 280.00),
            ],
        )
        
        # Insert CUSTOMER records
        cursor.executemany(
            """
            INSERT INTO CUSTOMER (user_id, loyality_point, tier_id)
            VALUES (%s, %s, %s)
            """,
            [
                (2, 150, 1),
                (3, 500, 2),
                (6, 1200, 3),
                (7, 50, 1),
                (8, 300, 2),
                (9, 850, 3),
                (10, 0, 1),
            ],
        )

    cursor.execute("SELECT COUNT(*) FROM TOURNAMENT")
    tournament_count = cursor.fetchone()[0]
    if tournament_count == 0:
        cursor.executemany(
            """
            INSERT INTO TOURNAMENT (
                tournament_id,
                title,
                format,
                max_participant,
                start_date,
                end_date,
                start_time,
                end_time,
                entry_fee,
                open_to_registration,
                branch_id,
                game_id,
                prize_summary,
                required_tier_id,
                status,
                created_by
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            [
                (1, "Catan Championship", "single_elimination", 16, "2026-05-20", "2026-05-21", "18:00:00", "21:00:00", 150.00, True, 1, 1, "Trophy + 500 TL cafe credit", 1, "open", 1),
                (2, "Azul Quick Cup", "round_robin", 8, "2026-05-25", "2026-05-26", "17:00:00", "20:00:00", 100.00, True, 2, 3, "Medals + merch bundle", 1, "open", 1),
                (3, "Ticket to Ride Masters", "single_elimination", 32, "2026-06-10", "2026-06-12", "14:00:00", "19:00:00", 200.00, True, 1, 2, "2000 TL Cash Prize", 2, "upcoming", 1),
                (4, "Wingspan Beginners", "swiss", 12, "2026-04-10", "2026-04-11", "13:00:00", "17:00:00", 50.00, False, 2, 4, "Board Game Set", 1, "completed", 1),
            ],
        )

    cursor.execute("SELECT COUNT(*) FROM TOURNAMENT_REGISTRATION")
    registration_count = cursor.fetchone()[0]
    if registration_count == 0:
        cursor.executemany(
            """
            INSERT INTO TOURNAMENT_REGISTRATION (
                registration_id, tournament_id, user_id, payment_status, paid_fee, registration_status
            )
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            [
                (1, 1, 2, "completed", 150.00, "registered"),
                (2, 1, 3, "completed", 150.00, "registered"),
                (3, 1, 6, "completed", 150.00, "registered"),
                (4, 1, 7, "pending", 0.00, "registered"),
                (5, 4, 8, "completed", 50.00, "attended"),
                (6, 4, 9, "completed", 50.00, "attended"),
                (7, 4, 10, "completed", 50.00, "attended"),
                (8, 4, 2, "completed", 50.00, "attended"),
            ],
        )

    cursor.execute("SELECT COUNT(*) FROM TOURNAMENT_MATCH")
    match_count = cursor.fetchone()[0]
    if match_count == 0:
        cursor.executemany(
            """
            INSERT INTO TOURNAMENT_MATCH (
                tournament_id, match_id, user_id, player_two_id, winner_user_id, score, status, round_number, branch_id, table_id
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            [
                (4, 1, 8, 9, 8, "2-1", "completed", 1, 2, 1),
                (4, 2, 10, 2, 2, "0-3", "completed", 1, 2, 2),
                (4, 3, 8, 2, 8, "1-0", "completed", 2, 2, 1),
            ],
        )

    cursor.execute("SELECT COUNT(*) FROM TOURNAMENT_RESULT")
    result_count = cursor.fetchone()[0]
    if result_count == 0:
        cursor.executemany(
            """
            INSERT INTO TOURNAMENT_RESULT (
                tournament_id, result_id, prize, loyality_point
            )
            VALUES (%s, %s, %s, %s)
            """,
            [
                (4, 1, "Board Game Set", 500),
                (4, 2, "Cafe Credit 100 TL", 250),
            ],
        )

    cursor.execute("SELECT COUNT(*) FROM TOURNAMENT_STANDING")
    standing_count = cursor.fetchone()[0]
    if standing_count == 0:
        cursor.executemany(
            """
            INSERT INTO TOURNAMENT_STANDING (
                tournament_id, user_id, wins, losses, points, rank_position, prize_awarded
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            [
                (4, 8, 2, 0, 6, 1, "Board Game Set"),
                (4, 2, 1, 1, 3, 2, "Cafe Credit 100 TL"),
                (4, 9, 0, 1, 0, 3, None),
                (4, 10, 0, 1, 0, 4, None),
            ],
        )

    cursor.execute("SELECT COUNT(*) FROM ORDER_ENTITY")
    order_count = cursor.fetchone()[0]
    if order_count == 0:
        cursor.executemany(
            """
            INSERT INTO ORDER_ENTITY (
                order_id, user_id, order_status, total_price, timestamp
            )
            VALUES (%s, %s, %s, %s, %s)
            """,
            [
                (1, 2, "completed", 0.00, "2026-05-01 14:30:00"),
                (2, 3, "completed", 0.00, "2026-05-02 18:15:00"),
                (3, 6, "completed", 0.00, "2026-05-03 19:00:00"),
                (4, 8, "pending", 0.00, "2026-05-06 12:00:00"),
            ],
        )

        cursor.executemany(
            """
            INSERT INTO ORDER_NUTRITION (
                order_id, item_id, quantity
            )
            VALUES (%s, %s, %s)
            """,
            [
                (1, 1, 1),
                (1, 2, 1),
                (2, 3, 1),
                (2, 1, 1),
                (3, 8, 1),
                (3, 9, 1),
                (4, 10, 1),
                (4, 6, 1),
            ],
        )

    cursor.execute("SELECT COUNT(*) FROM SESSION")
    session_count = cursor.fetchone()[0]
    if session_count == 0:
        cursor.executemany(
            """
            INSERT INTO SESSION (
                session_id, food_beverage_fee, damage_fee, table_fee
            )
            VALUES (%s, %s, %s, %s)
            """,
            [
                (1, 200.00, 0.00, 50.00),
                (2, 340.00, 0.00, 100.00),
                (3, 0.00, 0.00, 0.00),
            ],
        )
        
        cursor.executemany(
            """
            INSERT INTO SESSION_STATUS (session_id, status)
            VALUES (%s, %s)
            """,
            [
                (1, "completed"),
                (2, "completed"),
                (3, "active"),
            ],
        )

    cursor.execute("SELECT COUNT(*) FROM TIME_SLOT")
    time_slot_count = cursor.fetchone()[0]
    if time_slot_count == 0:
        cursor.executemany(
            """
            INSERT INTO TIME_SLOT (
                start_hour, end_hour, date, branch_id, table_id, user_id, number_of_people
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            [
                ("14:00:00", "16:00:00", "2026-05-01", 1, 1, 2, 2),
                ("18:00:00", "21:00:00", "2026-05-02", 2, 3, 3, 4),
                ("15:00:00", "18:00:00", "2026-05-06", 1, 2, 6, 3),
            ],
        )
        
        cursor.executemany(
            """
            INSERT INTO SESSION_BOOK_SLOT (
                start_hour, end_hour, date, branch_id, table_id, session_id
            )
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            [
                ("14:00:00", "16:00:00", "2026-05-01", 1, 1, 1),
                ("18:00:00", "21:00:00", "2026-05-02", 2, 3, 2),
                ("15:00:00", "18:00:00", "2026-05-06", 1, 2, 3),
            ],
        )

    cursor.execute("SELECT COUNT(*) FROM SESSION_USE_COPY")
    session_use_copy_count = cursor.fetchone()[0]
    if session_use_copy_count == 0:
        cursor.executemany(
            """
            INSERT INTO SESSION_USE_COPY (
                session_id, game_id, copy_id, is_current
            )
            VALUES (%s, %s, %s, %s)
            """,
            [
                (1, 1, 1, False),
                (2, 3, 1, False),
                (3, 2, 1, True),
            ],
        )


def _ensure_table_entity_capacity(cursor):
    cursor.execute(
        """
        SELECT COUNT(*)
        FROM information_schema.columns
        WHERE table_schema = DATABASE()
          AND table_name = 'TABLE_ENTITY'
          AND column_name = 'capacity'
        """
    )
    has_capacity = cursor.fetchone()[0] > 0
    if not has_capacity:
        cursor.execute("ALTER TABLE TABLE_ENTITY ADD COLUMN capacity INT NOT NULL DEFAULT 4")


def _ensure_session_use_copy_history(cursor):
    cursor.execute(
        """
        SELECT COUNT(*)
        FROM information_schema.columns
        WHERE table_schema = DATABASE()
          AND table_name = 'SESSION_USE_COPY'
          AND column_name = 'is_current'
        """
    )
    has_is_current = cursor.fetchone()[0] > 0
    if not has_is_current:
        cursor.execute("ALTER TABLE SESSION_USE_COPY ADD COLUMN is_current BOOLEAN NOT NULL DEFAULT TRUE")

    cursor.execute(
        """
        SELECT COUNT(*)
        FROM information_schema.columns
        WHERE table_schema = DATABASE()
          AND table_name = 'SESSION_USE_COPY'
          AND column_name = 'reserved_at'
        """
    )
    has_reserved_at = cursor.fetchone()[0] > 0
    if not has_reserved_at:
        cursor.execute(
            "ALTER TABLE SESSION_USE_COPY ADD COLUMN reserved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP"
        )

    cursor.execute(
        """
        SELECT COUNT(*)
        FROM information_schema.columns
        WHERE table_schema = DATABASE()
          AND table_name = 'SESSION_USE_COPY'
          AND column_name = 'released_at'
        """
    )
    has_released_at = cursor.fetchone()[0] > 0
    if not has_released_at:
        cursor.execute("ALTER TABLE SESSION_USE_COPY ADD COLUMN released_at TIMESTAMP NULL DEFAULT NULL")


def _ensure_tournament_extensions(cursor):
    tournament_columns = {
        "start_time": "ALTER TABLE TOURNAMENT ADD COLUMN start_time TIME DEFAULT '18:00:00'",
        "end_time": "ALTER TABLE TOURNAMENT ADD COLUMN end_time TIME DEFAULT '21:00:00'",
        "game_id": "ALTER TABLE TOURNAMENT ADD COLUMN game_id INT NULL",
        "prize_summary": "ALTER TABLE TOURNAMENT ADD COLUMN prize_summary VARCHAR(255) NULL",
        "required_tier_id": "ALTER TABLE TOURNAMENT ADD COLUMN required_tier_id INT NULL",
        "status": "ALTER TABLE TOURNAMENT ADD COLUMN status VARCHAR(30) DEFAULT 'open'",
        "created_by": "ALTER TABLE TOURNAMENT ADD COLUMN created_by INT NULL",
    }
    for column_name, alter_sql in tournament_columns.items():
        cursor.execute(
            """
            SELECT COUNT(*)
            FROM information_schema.columns
            WHERE table_schema = DATABASE()
              AND table_name = 'TOURNAMENT'
              AND column_name = %s
            """,
            [column_name],
        )
        if cursor.fetchone()[0] == 0:
            cursor.execute(alter_sql)

    cursor.execute(
        """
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
        )
        """
    )
    cursor.execute(
        """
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
        )
        """
    )
    match_columns = {
        "player_two_id": "ALTER TABLE TOURNAMENT_MATCH ADD COLUMN player_two_id INT NULL",
        "winner_user_id": "ALTER TABLE TOURNAMENT_MATCH ADD COLUMN winner_user_id INT NULL",
        "score": "ALTER TABLE TOURNAMENT_MATCH ADD COLUMN score VARCHAR(100) NULL",
        "branch_id": "ALTER TABLE TOURNAMENT_MATCH ADD COLUMN branch_id INT NULL",
        "table_id": "ALTER TABLE TOURNAMENT_MATCH ADD COLUMN table_id INT NULL",
        "scheduled_date": "ALTER TABLE TOURNAMENT_MATCH ADD COLUMN scheduled_date DATE NULL",
        "start_time": "ALTER TABLE TOURNAMENT_MATCH ADD COLUMN start_time TIME NULL",
        "end_time": "ALTER TABLE TOURNAMENT_MATCH ADD COLUMN end_time TIME NULL",
        "seed_order": "ALTER TABLE TOURNAMENT_MATCH ADD COLUMN seed_order INT NULL",
        "is_bye": "ALTER TABLE TOURNAMENT_MATCH ADD COLUMN is_bye BOOLEAN DEFAULT FALSE",
        "source_match_one_id": "ALTER TABLE TOURNAMENT_MATCH ADD COLUMN source_match_one_id INT NULL",
        "source_match_two_id": "ALTER TABLE TOURNAMENT_MATCH ADD COLUMN source_match_two_id INT NULL",
    }
    for column_name, alter_sql in match_columns.items():
        cursor.execute(
            """
            SELECT COUNT(*)
            FROM information_schema.columns
            WHERE table_schema = DATABASE()
              AND table_name = 'TOURNAMENT_MATCH'
              AND column_name = %s
            """,
            [column_name],
        )
        if cursor.fetchone()[0] == 0:
            cursor.execute(alter_sql)
