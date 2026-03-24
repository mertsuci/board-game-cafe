from core.database.db_manager import execute_read, execute_write


class ReservationRepository:
    @staticmethod
    def list_tables_by_branch(branch_id):
        sql = """
            SELECT te.branch_id, te.table_id
            FROM TABLE_ENTITY te
            WHERE te.branch_id = %s
            ORDER BY te.table_id
        """
        return execute_read(sql, [branch_id])

    @staticmethod
    def list_valid_time_slots(slot_date=None):
        sql = "SELECT date, start_hour, end_hour FROM TIME_SLOT"
        params = []
        if slot_date:
            sql += " WHERE date = %s"
            params.append(slot_date)
        sql += " ORDER BY date, start_hour"
        return execute_read(sql, params)

    @staticmethod
    def list_available_slots(branch_id, slot_date):
        sql = """
            SELECT hs.branch_id, hs.table_id, hs.date, hs.start_hour, hs.end_hour
            FROM HAS_TABLE_SLOT hs
            LEFT JOIN BOOKS_SESSION bs
              ON hs.date = bs.date
             AND hs.start_hour = bs.start_hour
             AND hs.end_hour = bs.end_hour
            WHERE hs.branch_id = %s
              AND hs.date = %s
              AND bs.session_id IS NULL
            ORDER BY hs.table_id, hs.start_hour
        """
        return execute_read(sql, [branch_id, slot_date])

    @staticmethod
    def validate_reservation_conflict(branch_id, table_id, slot_date, start_hour, end_hour):
        sql = """
            SELECT COUNT(*) AS conflict_count
            FROM HAS_TABLE_SLOT hs
            JOIN BOOKS_SESSION bs
              ON hs.date = bs.date
             AND hs.start_hour = bs.start_hour
             AND hs.end_hour = bs.end_hour
            WHERE hs.branch_id = %s
              AND hs.table_id = %s
              AND hs.date = %s
              AND hs.start_hour = %s
              AND hs.end_hour = %s
        """
        rows = execute_read(sql, [branch_id, table_id, slot_date, start_hour, end_hour])
        return rows[0]["conflict_count"] > 0

    @staticmethod
    def create_session(table_fee=0.0, food_drink_fee=0.0, damage_fee=0.0):
        sql = """
            INSERT INTO `SESSION` (session_id, bill, food_drink_fee, damage_fee, table_fee)
            VALUES (
                (SELECT COALESCE(MAX(session_id), 0) + 1 FROM `SESSION`),
                (%s + %s + %s),
                %s,
                %s,
                %s
            )
        """
        execute_write(sql, [table_fee, food_drink_fee, damage_fee, food_drink_fee, damage_fee, table_fee])
        created = execute_read("SELECT MAX(session_id) AS session_id FROM `SESSION`")
        return created[0]["session_id"] if created else None

    @staticmethod
    def book_session_slot(session_id, slot_date, start_hour, end_hour):
        sql = """
            INSERT INTO BOOKS_SESSION (session_id, date, start_hour, end_hour)
            VALUES (%s, %s, %s, %s)
        """
        return execute_write(sql, [session_id, slot_date, start_hour, end_hour])

    @staticmethod
    def create_reservation(customer_id, session_id, number_of_people):
        sql = """
            INSERT INTO RESERVE (customer_id, session_id, number_of_people)
            VALUES (%s, %s, %s)
        """
        return execute_write(sql, [customer_id, session_id, number_of_people])

    @staticmethod
    def link_session_to_customer(customer_id, session_id, number_of_people):
        return ReservationRepository.create_reservation(customer_id, session_id, number_of_people)

    @staticmethod
    def delete_reservation(customer_id, session_id):
        sql = "DELETE FROM RESERVE WHERE customer_id = %s AND session_id = %s"
        return execute_write(sql, [customer_id, session_id])

    @staticmethod
    def list_game_copies_by_branch(branch_id, only_available=True):
        sql = """
            SELECT gc.game_id, gc.copy_id, gc.condition, gc.is_available, gc.branch_id, g.name AS game_name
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
    def attach_game_copy_to_session(session_id, game_id, copy_id):
        insert_sql = """
            INSERT INTO USES (session_id, game_id, copy_id)
            VALUES (%s, %s, %s)
        """
        affected_insert = execute_write(insert_sql, [session_id, game_id, copy_id])
        update_sql = "UPDATE GAME_COPY SET is_available = FALSE WHERE game_id = %s AND copy_id = %s"
        execute_write(update_sql, [game_id, copy_id])
        return affected_insert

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
