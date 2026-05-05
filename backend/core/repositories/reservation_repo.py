from django.db import connection, transaction

from core.database.db_manager import execute_read, execute_write


class ReservationRepository:
    @staticmethod
    def _table_has_column(table_name, column_name):
        sql = """
            SELECT COUNT(*) AS column_count
            FROM information_schema.columns
            WHERE table_schema = DATABASE()
              AND table_name = %s
              AND column_name = %s
        """
        rows = execute_read(sql, [table_name, column_name])
        return rows[0]["column_count"] > 0

    @staticmethod
    def _session_history_enabled():
        return (
            ReservationRepository._table_has_column("SESSION_USE_COPY", "is_current")
            and ReservationRepository._table_has_column("SESSION_USE_COPY", "reserved_at")
            and ReservationRepository._table_has_column("SESSION_USE_COPY", "released_at")
        )

    @staticmethod
    def list_tables_by_branch(branch_id):
        sql = """
            SELECT te.branch_id, te.table_id, te.capacity
            FROM TABLE_ENTITY te
            WHERE te.branch_id = %s
            ORDER BY te.table_id
        """
        return execute_read(sql, [branch_id])

    @staticmethod
    def list_available_tables(branch_id, slot_date=None, start_hour=None, end_hour=None, party_size=None):
        sql = """
            SELECT te.branch_id, te.table_id, te.capacity
            FROM TABLE_ENTITY te
            WHERE te.branch_id = %s
        """
        params = [branch_id]

        if party_size:
            sql += " AND te.capacity >= %s"
            params.append(party_size)

        if slot_date and start_hour and end_hour:
            sql += """
                AND NOT EXISTS (
                    SELECT 1
                    FROM TIME_SLOT t
                    WHERE t.branch_id = te.branch_id
                      AND t.table_id = te.table_id
                      AND t.date = %s
                      AND NOT (t.end_hour <= %s OR t.start_hour >= %s)
                )
            """
            params.extend([slot_date, start_hour, end_hour])

        sql += " ORDER BY te.capacity, te.table_id"
        return execute_read(sql, params)

    @staticmethod
    def list_valid_time_slots(slot_date=None):
        sql = "SELECT start_hour, end_hour, date, branch_id, table_id, user_id, number_of_people FROM TIME_SLOT"
        params = []
        if slot_date:
            sql += " WHERE date = %s"
            params.append(slot_date)
        sql += " ORDER BY date, start_hour, branch_id, table_id"
        return execute_read(sql, params)

    @staticmethod
    def list_available_slots(branch_id, slot_date):
        sql = """
            SELECT t.branch_id, t.table_id, t.date, t.start_hour, t.end_hour
            FROM TIME_SLOT t
            WHERE t.branch_id = %s
              AND t.date = %s
            ORDER BY t.table_id, t.start_hour
        """
        return execute_read(sql, [branch_id, slot_date])

    @staticmethod
    def validate_reservation_conflict(branch_id, table_id, slot_date, start_hour, end_hour):
        sql = """
            SELECT COUNT(*) AS conflict_count
            FROM TIME_SLOT t
            WHERE t.branch_id = %s
              AND t.table_id = %s
              AND t.date = %s
              AND t.start_hour = %s
              AND t.end_hour = %s
        """
        rows = execute_read(sql, [branch_id, table_id, slot_date, start_hour, end_hour])
        return rows[0]["conflict_count"] > 0

    @staticmethod
    def validate_customer_reservation_conflict(customer_id, slot_date, start_hour, end_hour):
        sql = """
            SELECT COUNT(*) AS conflict_count
            FROM TIME_SLOT t
            WHERE t.user_id = %s
              AND t.date = %s
              AND NOT (t.end_hour <= %s OR t.start_hour >= %s)
        """
        rows = execute_read(sql, [customer_id, slot_date, start_hour, end_hour])
        return rows[0]["conflict_count"] > 0

    @staticmethod
    def count_active_reservations(customer_id):
        sql = """
            SELECT COUNT(*) AS reservation_count
            FROM TIME_SLOT t
            LEFT JOIN SESSION_BOOK_SLOT sb
              ON sb.start_hour = t.start_hour
             AND sb.end_hour = t.end_hour
             AND sb.date = t.date
            LEFT JOIN SESSION_STATUS ss ON ss.session_id = sb.session_id
            WHERE t.user_id = %s
              AND t.date >= CURDATE()
              AND COALESCE(ss.status, 'booked') <> 'completed'
        """
        rows = execute_read(sql, [customer_id])
        return rows[0]["reservation_count"] if rows else 0

    @staticmethod
    def create_session(table_fee=0.0, food_drink_fee=0.0, damage_fee=0.0):
        next_id_row = execute_read("SELECT COALESCE(MAX(session_id), 0) + 1 AS next_id FROM SESSION")
        next_id = next_id_row[0]["next_id"] if next_id_row else 1

        sql = """
            INSERT INTO SESSION (session_id, food_beverage_fee, damage_fee, table_fee)
            VALUES (%s, %s, %s, %s)
        """
        execute_write(sql, [next_id, food_drink_fee, damage_fee, table_fee])
        status_sql = """
            INSERT INTO SESSION_STATUS (session_id, status)
            VALUES (%s, %s)
            ON DUPLICATE KEY UPDATE status = VALUES(status)
        """
        execute_write(status_sql, [next_id, "booked"])
        return next_id

    @staticmethod
    def create_time_slot(start_hour, end_hour, slot_date, branch_id, table_id, customer_id, number_of_people):
        sql = """
            INSERT INTO TIME_SLOT (start_hour, end_hour, date, branch_id, table_id, user_id, number_of_people)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """
        return execute_write(sql, [start_hour, end_hour, slot_date, branch_id, table_id, customer_id, number_of_people])

    @staticmethod
    def book_session_slot(session_id, slot_date, start_hour, end_hour, branch_id, table_id):
        if ReservationRepository._table_has_column("SESSION_BOOK_SLOT", "branch_id"):
            sql = """
                INSERT INTO SESSION_BOOK_SLOT (start_hour, end_hour, date, branch_id, table_id, session_id)
                VALUES (%s, %s, %s, %s, %s, %s)
            """
            params = [start_hour, end_hour, slot_date, branch_id, table_id, session_id]
        else:
            sql = """
                INSERT INTO SESSION_BOOK_SLOT (start_hour, end_hour, date, session_id)
                VALUES (%s, %s, %s, %s)
            """
            params = [start_hour, end_hour, slot_date, session_id]
        return execute_write(sql, params)

    @staticmethod
    def create_reservation(customer_id, session_id, number_of_people):
        slot_sql = """
            SELECT t.start_hour, t.end_hour, t.date, t.branch_id, t.table_id
            FROM SESSION_BOOK_SLOT sb
            JOIN TIME_SLOT t
              ON t.start_hour = sb.start_hour
             AND t.end_hour = sb.end_hour
             AND t.date = sb.date
            WHERE sb.session_id = %s
            LIMIT 1
        """
        slots = execute_read(slot_sql, [session_id])
        if not slots:
            return 0

        update_sql = """
            UPDATE TIME_SLOT
            SET number_of_people = %s
            WHERE start_hour = %s
              AND end_hour = %s
              AND date = %s
              AND branch_id = %s
              AND table_id = %s
              AND user_id = %s
            LIMIT 1
        """
        slot = slots[0]
        return execute_write(
            update_sql,
            [
                number_of_people,
                slot["start_hour"],
                slot["end_hour"],
                slot["date"],
                slot["branch_id"],
                slot["table_id"],
                customer_id,
            ],
        )

    @staticmethod
    def link_session_to_customer(customer_id, session_id, number_of_people):
        return ReservationRepository.create_reservation(customer_id, session_id, number_of_people)

    @staticmethod
    def delete_reservation(customer_id, session_id):
        slot = ReservationRepository.get_session_slot(session_id)
        if not slot or int(slot["user_id"]) != int(customer_id):
            return 0

        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute("DELETE FROM GAME_CREATE_INCIDENT WHERE session_id = %s", [session_id])
                cursor.execute("DELETE FROM SESSION_USE_COPY WHERE session_id = %s", [session_id])
                cursor.execute("DELETE FROM SESSION_STATUS WHERE session_id = %s", [session_id])
                cursor.execute("DELETE FROM SESSION_BOOK_SLOT WHERE session_id = %s", [session_id])
                cursor.execute("DELETE FROM SESSION WHERE session_id = %s", [session_id])
                cursor.execute(
                    """
                    DELETE FROM TIME_SLOT
                    WHERE start_hour = %s
                      AND end_hour = %s
                      AND date = %s
                      AND branch_id = %s
                      AND table_id = %s
                      AND user_id = %s
                    LIMIT 1
                    """,
                    [
                        slot["start_hour"],
                        slot["end_hour"],
                        slot["date"],
                        slot["branch_id"],
                        slot["table_id"],
                        customer_id,
                    ],
                )
                return cursor.rowcount

    @staticmethod
    def list_game_copies_by_branch(branch_id, only_available=True):
        sql = """
            SELECT gc.game_id, gc.copy_id, gc.`condition` AS `condition`, gc.is_available, gc.branch_id, g.name AS game_name
            FROM GAME_COPY gc
            JOIN GAME g ON g.game_id = gc.game_id
            WHERE gc.branch_id = %s
        """
        params = [branch_id]
        if only_available:
            sql += " AND gc.is_available = TRUE"
        sql += " ORDER BY g.name, gc.copy_id"
        return execute_read(sql, params)

    @staticmethod
    def get_session_slot(session_id):
        join_clause = """
            LEFT JOIN SESSION_BOOK_SLOT sb
                ON sb.start_hour = t.start_hour
               AND sb.end_hour = t.end_hour
               AND sb.date = t.date
        """
        if ReservationRepository._table_has_column("SESSION_BOOK_SLOT", "branch_id"):
            join_clause = """
                LEFT JOIN SESSION_BOOK_SLOT sb
                    ON sb.start_hour = t.start_hour
                   AND sb.end_hour = t.end_hour
                   AND sb.date = t.date
                   AND sb.branch_id = t.branch_id
                   AND sb.table_id = t.table_id
            """

        sql = f"""
            SELECT
                sb.session_id,
                t.start_hour,
                t.end_hour,
                t.date,
                t.branch_id,
                t.table_id,
                t.user_id,
                t.number_of_people
            FROM TIME_SLOT t
            {join_clause}
            WHERE sb.session_id = %s
            LIMIT 1
        """
        rows = execute_read(sql, [session_id])
        return rows[0] if rows else None

    @staticmethod
    def find_available_game_copy_for_slot(branch_id, game_id, slot_date, start_hour, end_hour, exclude_session_id=None):
        session_history_sql = "AND conflict_suc.is_current = TRUE" if ReservationRepository._session_history_enabled() else ""
        params = [branch_id, game_id]
        exclude_sql = ""
        if exclude_session_id is not None:
            exclude_sql = " AND conflict_suc.session_id <> %s"
            params.append(exclude_session_id)
        params.extend([slot_date, start_hour, end_hour])
        join_guard_sql = ""
        if ReservationRepository._table_has_column("SESSION_BOOK_SLOT", "branch_id"):
            join_guard_sql = """
                   AND conflict_t.branch_id = conflict_sb.branch_id
                   AND conflict_t.table_id = conflict_sb.table_id
            """

        sql = f"""
            SELECT gc.game_id, gc.copy_id
            FROM GAME_COPY gc
            WHERE gc.branch_id = %s
              AND gc.game_id = %s
              AND gc.is_available = TRUE
              AND NOT EXISTS (
                  SELECT 1
                  FROM SESSION_USE_COPY conflict_suc
                  JOIN SESSION_BOOK_SLOT conflict_sb
                    ON conflict_sb.session_id = conflict_suc.session_id
                  JOIN TIME_SLOT conflict_t
                    ON conflict_t.start_hour = conflict_sb.start_hour
                   AND conflict_t.end_hour = conflict_sb.end_hour
                   AND conflict_t.date = conflict_sb.date
                   {join_guard_sql}
                  LEFT JOIN SESSION_STATUS conflict_ss
                    ON conflict_ss.session_id = conflict_suc.session_id
                  WHERE conflict_suc.game_id = gc.game_id
                    AND conflict_suc.copy_id = gc.copy_id
                    {session_history_sql}
                    {exclude_sql}
                    AND conflict_t.date = %s
                    AND NOT (conflict_t.end_hour <= %s OR conflict_t.start_hour >= %s)
                    AND COALESCE(conflict_ss.status, 'booked') <> 'completed'
              )
            ORDER BY gc.copy_id
            LIMIT 1
        """
        return execute_read(sql, params)

    @staticmethod
    def list_available_games_for_session(session_id, branch_id, search=None):
        slot = ReservationRepository.get_session_slot(session_id)
        if not slot:
            return []

        params = [branch_id, slot["date"], slot["start_hour"], slot["end_hour"], session_id]
        search_sql = ""
        if search:
            search_sql = " AND g.name LIKE %s"
            params.append(f"%{search}%")

        session_history_sql = "AND suc.is_current = TRUE" if ReservationRepository._session_history_enabled() else ""
        join_guard_sql = ""
        if ReservationRepository._table_has_column("SESSION_BOOK_SLOT", "branch_id"):
            join_guard_sql = """
                   AND t.branch_id = sb.branch_id
                   AND t.table_id = sb.table_id
            """

        sql = f"""
            SELECT DISTINCT
                g.game_id,
                g.name,
                g.genre,
                g.player_count_range,
                g.avg_play_time,
                g.description,
                g.complexity_rate
            FROM GAME g
            JOIN GAME_COPY gc
              ON gc.game_id = g.game_id
            WHERE gc.branch_id = %s
              AND gc.is_available = TRUE
              {search_sql}
              AND EXISTS (
                  SELECT 1
                  FROM GAME_COPY branch_copy
                  WHERE branch_copy.game_id = g.game_id
                    AND branch_copy.branch_id = gc.branch_id
                    AND branch_copy.is_available = TRUE
                    AND NOT EXISTS (
                        SELECT 1
                        FROM SESSION_USE_COPY suc
                        JOIN SESSION_BOOK_SLOT sb
                          ON sb.session_id = suc.session_id
                        JOIN TIME_SLOT t
                          ON t.start_hour = sb.start_hour
                         AND t.end_hour = sb.end_hour
                         AND t.date = sb.date
                         {join_guard_sql}
                        LEFT JOIN SESSION_STATUS ss
                          ON ss.session_id = suc.session_id
                        WHERE suc.game_id = branch_copy.game_id
                          AND suc.copy_id = branch_copy.copy_id
                          {session_history_sql}
                          AND suc.session_id <> %s
                          AND t.date = %s
                          AND NOT (t.end_hour <= %s OR t.start_hour >= %s)
                          AND COALESCE(ss.status, 'booked') <> 'completed'
                    )
              )
            ORDER BY g.name
        """
        return execute_read(sql, [branch_id, *([] if not search else [f"%{search}%"]), session_id, slot["date"], slot["start_hour"], slot["end_hour"]])

    @staticmethod
    def list_all_game_copies(branch_id=None):
        sql = """
            SELECT
                gc.game_id,
                gc.copy_id,
                gc.`condition` AS `condition`,
                gc.is_available,
                gc.branch_id,
                b.name AS branch_name,
                g.name AS game_name,
                g.genre,
                g.player_count_range,
                g.avg_play_time
            FROM GAME_COPY gc
            JOIN GAME g ON g.game_id = gc.game_id
            JOIN BRANCH b ON b.branch_id = gc.branch_id
        """
        params = []
        if branch_id:
            sql += " WHERE gc.branch_id = %s"
            params.append(branch_id)
        sql += " ORDER BY g.name, gc.branch_id, gc.copy_id"
        return execute_read(sql, params)

    @staticmethod
    def list_session_game_copies(session_id):
        if ReservationRepository._session_history_enabled():
            sql = """
                SELECT
                    suc.session_id,
                    suc.game_id,
                    suc.copy_id,
                    suc.is_current,
                    suc.reserved_at,
                    suc.released_at,
                    gc.branch_id,
                    gc.`condition` AS `condition`,
                    gc.is_available,
                    g.name AS game_name
                FROM SESSION_USE_COPY suc
                JOIN GAME_COPY gc
                  ON gc.game_id = suc.game_id
                 AND gc.copy_id = suc.copy_id
                JOIN GAME g ON g.game_id = suc.game_id
                WHERE suc.session_id = %s
                ORDER BY suc.is_current DESC, COALESCE(suc.released_at, suc.reserved_at) DESC, g.name, suc.copy_id
            """
        else:
            sql = """
                SELECT
                    suc.session_id,
                    suc.game_id,
                    suc.copy_id,
                    TRUE AS is_current,
                    NULL AS reserved_at,
                    NULL AS released_at,
                    gc.branch_id,
                    gc.`condition` AS `condition`,
                    gc.is_available,
                    g.name AS game_name
                FROM SESSION_USE_COPY suc
                JOIN GAME_COPY gc
                  ON gc.game_id = suc.game_id
                 AND gc.copy_id = suc.copy_id
                JOIN GAME g ON g.game_id = suc.game_id
                WHERE suc.session_id = %s
                ORDER BY g.name, suc.copy_id
            """
        return execute_read(sql, [session_id])

    @staticmethod
    def list_session_game_copies_for_user(session_id, user_id):
        if ReservationRepository._session_history_enabled():
            sql = """
                SELECT
                    suc.session_id,
                    suc.game_id,
                    suc.copy_id,
                    suc.is_current,
                    suc.reserved_at,
                    suc.released_at,
                    gc.branch_id,
                    gc.`condition` AS `condition`,
                    gc.is_available,
                    g.name AS game_name,
                    gr.rating AS user_rating,
                    gr.comment AS user_comment
                FROM SESSION_USE_COPY suc
                JOIN GAME_COPY gc
                  ON gc.game_id = suc.game_id
                 AND gc.copy_id = suc.copy_id
                JOIN GAME g ON g.game_id = suc.game_id
                LEFT JOIN GAME_RATING gr
                  ON gr.game_id = suc.game_id
                 AND gr.user_id = %s
                WHERE suc.session_id = %s
                ORDER BY suc.is_current DESC, COALESCE(suc.released_at, suc.reserved_at) DESC, g.name, suc.copy_id
            """
        else:
            sql = """
                SELECT
                    suc.session_id,
                    suc.game_id,
                    suc.copy_id,
                    TRUE AS is_current,
                    NULL AS reserved_at,
                    NULL AS released_at,
                    gc.branch_id,
                    gc.`condition` AS `condition`,
                    gc.is_available,
                    g.name AS game_name,
                    gr.rating AS user_rating,
                    gr.comment AS user_comment
                FROM SESSION_USE_COPY suc
                JOIN GAME_COPY gc
                  ON gc.game_id = suc.game_id
                 AND gc.copy_id = suc.copy_id
                JOIN GAME g ON g.game_id = suc.game_id
                LEFT JOIN GAME_RATING gr
                  ON gr.game_id = suc.game_id
                 AND gr.user_id = %s
                WHERE suc.session_id = %s
                ORDER BY g.name, suc.copy_id
            """
        return execute_read(sql, [user_id, session_id])

    @staticmethod
    def list_customer_reservations(customer_id):
        join_clause = """
            LEFT JOIN SESSION_BOOK_SLOT sb
                ON sb.start_hour = t.start_hour
               AND sb.end_hour = t.end_hour
               AND sb.date = t.date
        """
        if ReservationRepository._table_has_column("SESSION_BOOK_SLOT", "branch_id"):
            join_clause = """
                LEFT JOIN SESSION_BOOK_SLOT sb
                    ON sb.start_hour = t.start_hour
                   AND sb.end_hour = t.end_hour
                   AND sb.date = t.date
                   AND sb.branch_id = t.branch_id
                   AND sb.table_id = t.table_id
            """

        sql = f"""
            SELECT
                t.start_hour,
                t.end_hour,
                t.date,
                t.branch_id,
                t.table_id,
                t.user_id,
                t.number_of_people,
                b.name AS branch_name,
                sb.session_id,
                ss.status AS session_status,
                COALESCE(se.table_fee, 0) AS table_fee,
                COALESCE(se.food_beverage_fee, 0) AS food_beverage_fee,
                COALESCE(se.damage_fee, 0) AS damage_fee,
                COALESCE(se.table_fee, 0) + COALESCE(se.food_beverage_fee, 0) + COALESCE(se.damage_fee, 0) AS total_fee
            FROM TIME_SLOT t
            JOIN BRANCH b ON b.branch_id = t.branch_id
            {join_clause}
            LEFT JOIN SESSION se ON se.session_id = sb.session_id
            LEFT JOIN SESSION_STATUS ss ON ss.session_id = sb.session_id
            WHERE t.user_id = %s
            ORDER BY t.date, t.start_hour
        """
        return execute_read(sql, [customer_id])

    @staticmethod
    def list_admin_reservations(branch_id=None, slot_date=None, start_hour=None, end_hour=None, search_query=None):
        join_clause = """
            LEFT JOIN SESSION_BOOK_SLOT sb
                ON sb.start_hour = t.start_hour
               AND sb.end_hour = t.end_hour
               AND sb.date = t.date
        """
        if ReservationRepository._table_has_column("SESSION_BOOK_SLOT", "branch_id"):
            join_clause = """
                LEFT JOIN SESSION_BOOK_SLOT sb
                    ON sb.start_hour = t.start_hour
                   AND sb.end_hour = t.end_hour
                   AND sb.date = t.date
                   AND sb.branch_id = t.branch_id
                   AND sb.table_id = t.table_id
            """

        sql = f"""
            SELECT
                t.start_hour,
                t.end_hour,
                t.date,
                t.branch_id,
                t.table_id,
                t.user_id,
                t.number_of_people,
                b.name AS branch_name,
                s.full_name AS customer_name,
                sb.session_id,
                ss.status AS session_status,
                COALESCE(se.table_fee, 0) AS table_fee,
                COALESCE(se.food_beverage_fee, 0) AS food_beverage_fee,
                COALESCE(se.damage_fee, 0) AS damage_fee,
                COALESCE(se.table_fee, 0) + COALESCE(se.food_beverage_fee, 0) + COALESCE(se.damage_fee, 0) AS total_fee
            FROM TIME_SLOT t
            JOIN BRANCH b ON b.branch_id = t.branch_id
            JOIN STAFF s ON s.user_id = t.user_id
            {join_clause}
            LEFT JOIN SESSION se ON se.session_id = sb.session_id
            LEFT JOIN SESSION_STATUS ss ON ss.session_id = sb.session_id
            WHERE 1=1
        """
        params = []

        if branch_id:
            sql += " AND t.branch_id = %s"
            params.append(branch_id)

        if slot_date:
            sql += " AND t.date = %s"
            params.append(slot_date)

        if start_hour and end_hour:
            sql += " AND NOT (t.end_hour <= %s OR t.start_hour >= %s)"
            params.extend([start_hour, end_hour])

        if search_query:
            sql += " AND (s.full_name LIKE %s OR CAST(t.table_id AS CHAR) LIKE %s)"
            like_value = f"%{search_query}%"
            params.extend([like_value, like_value])

        sql += " ORDER BY t.date, t.start_hour"
        return execute_read(sql, params)

    @staticmethod
    def attach_game_copy_to_session(session_id, game_id, copy_id):
        slot = ReservationRepository.get_session_slot(session_id)
        if not slot:
            return 0

        available_copy = ReservationRepository.find_available_game_copy_for_slot(
            slot["branch_id"],
            game_id,
            slot["date"],
            slot["start_hour"],
            slot["end_hour"],
            exclude_session_id=session_id,
        )
        if not available_copy or int(available_copy[0]["copy_id"]) != int(copy_id):
            return 0

        with transaction.atomic():
            with connection.cursor() as cursor:
                if ReservationRepository._session_history_enabled():
                    cursor.execute(
                        """
                        UPDATE SESSION_USE_COPY
                        SET is_current = FALSE,
                            released_at = CURRENT_TIMESTAMP
                        WHERE session_id = %s
                          AND is_current = TRUE
                        """,
                        [session_id],
                    )

                    cursor.execute(
                        """
                        SELECT COUNT(*)
                        FROM SESSION_USE_COPY
                        WHERE session_id = %s
                          AND game_id = %s
                          AND copy_id = %s
                        """,
                        [session_id, game_id, copy_id],
                    )
                    exists = cursor.fetchone()[0] > 0
                    if exists:
                        cursor.execute(
                            """
                            UPDATE SESSION_USE_COPY
                            SET is_current = TRUE,
                                reserved_at = CURRENT_TIMESTAMP,
                                released_at = NULL
                            WHERE session_id = %s
                              AND game_id = %s
                              AND copy_id = %s
                            """,
                            [session_id, game_id, copy_id],
                        )
                        return cursor.rowcount

                    cursor.execute(
                        """
                        INSERT INTO SESSION_USE_COPY (session_id, game_id, copy_id, is_current, reserved_at, released_at)
                        VALUES (%s, %s, %s, TRUE, CURRENT_TIMESTAMP, NULL)
                        """,
                        [session_id, game_id, copy_id],
                    )
                    return cursor.rowcount

                cursor.execute(
                    """
                    INSERT IGNORE INTO SESSION_USE_COPY (session_id, game_id, copy_id)
                    VALUES (%s, %s, %s)
                    """,
                    [session_id, game_id, copy_id],
                )
                return cursor.rowcount

    @staticmethod
    def attach_first_available_game_copy(session_id, branch_id, game_id):
        slot = ReservationRepository.get_session_slot(session_id)
        if not slot:
            return 0

        rows = ReservationRepository.find_available_game_copy_for_slot(
            branch_id,
            game_id,
            slot["date"],
            slot["start_hour"],
            slot["end_hour"],
            exclude_session_id=session_id,
        )
        if not rows:
            return 0
        return ReservationRepository.attach_game_copy_to_session(session_id, rows[0]["game_id"], rows[0]["copy_id"])

    @staticmethod
    def update_game_copy_state(game_id, copy_id, copy_condition=None, is_available=None):
        updates = []
        params = []

        if copy_condition is not None:
            updates.append("`condition` = %s")
            params.append(copy_condition)

        if is_available is not None:
            updates.append("is_available = %s")
            params.append(is_available)

        if not updates:
            return 0

        sql = f"UPDATE GAME_COPY SET {', '.join(updates)} WHERE game_id = %s AND copy_id = %s"
        params.extend([game_id, copy_id])
        return execute_write(sql, params)

    @staticmethod
    def slot_has_game_availability(branch_id, game_id, slot_date, start_hour, end_hour):
        rows = ReservationRepository.find_available_game_copy_for_slot(
            branch_id,
            game_id,
            slot_date,
            start_hour,
            end_hour,
        )
        return len(rows) > 0

    @staticmethod
    def update_session_status(session_id, status):
        sql = """
            INSERT INTO SESSION_STATUS (session_id, status)
            VALUES (%s, %s)
            ON DUPLICATE KEY UPDATE status = VALUES(status)
        """
        return execute_write(sql, [session_id, status])
