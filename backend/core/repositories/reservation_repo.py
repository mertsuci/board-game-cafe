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

        slot = slots[0]
        delete_slot_sql = """
            DELETE FROM TIME_SLOT
            WHERE start_hour = %s
              AND end_hour = %s
              AND date = %s
              AND branch_id = %s
              AND table_id = %s
              AND user_id = %s
            LIMIT 1
        """
        return execute_write(
            delete_slot_sql,
            [
                slot["start_hour"],
                slot["end_hour"],
                slot["date"],
                slot["branch_id"],
                slot["table_id"],
                customer_id,
            ],
        )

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
        sql = """
            SELECT
                suc.session_id,
                suc.game_id,
                suc.copy_id,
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
        sql = """
            SELECT
                suc.session_id,
                suc.game_id,
                suc.copy_id,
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
        availability_sql = """
            SELECT is_available
            FROM GAME_COPY
            WHERE game_id = %s AND copy_id = %s
        """
        availability = execute_read(availability_sql, [game_id, copy_id])
        if not availability or not availability[0]["is_available"]:
            return 0

        insert_sql = """
            INSERT INTO SESSION_USE_COPY (session_id, game_id, copy_id)
            VALUES (%s, %s, %s)
        """
        affected_insert = execute_write(insert_sql, [session_id, game_id, copy_id])
        update_sql = "UPDATE GAME_COPY SET is_available = FALSE WHERE game_id = %s AND copy_id = %s"
        execute_write(update_sql, [game_id, copy_id])
        return affected_insert

    @staticmethod
    def attach_first_available_game_copy(session_id, branch_id, game_id):
        copy_sql = """
            SELECT gc.game_id, gc.copy_id
            FROM GAME_COPY gc
            WHERE gc.branch_id = %s
              AND gc.game_id = %s
              AND gc.is_available = TRUE
            ORDER BY gc.copy_id
            LIMIT 1
        """
        rows = execute_read(copy_sql, [branch_id, game_id])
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
    def update_session_status(session_id, status):
        sql = """
            INSERT INTO SESSION_STATUS (session_id, status)
            VALUES (%s, %s)
            ON DUPLICATE KEY UPDATE status = VALUES(status)
        """
        return execute_write(sql, [session_id, status])
