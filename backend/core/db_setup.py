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
        cursor.executemany(
            "INSERT INTO BEVERAGE (item_id, temperature, size) VALUES (%s, %s, %s)",
            [
                (1, "hot", "medium"),
                (2, "cold", "large"),
            ],
        )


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
        cursor.executemany(
            "INSERT INTO FOOD (item_id, category, is_vegan) VALUES (%s, %s, %s)",
            [
                (3, "main", False),
                (4, "main", True),
                (5, "dessert", False),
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
                entry_fee,
                open_to_registration,
                branch_id
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            [
                (1, "Catan Championship", "Swiss", 16, "2026-05-20", "2026-05-21", 150.00, True, 1),
                (2, "Azul Quick Cup", "Knockout", 8, "2026-05-25", "2026-05-26", 100.00, True, 2),
            ],
        )
