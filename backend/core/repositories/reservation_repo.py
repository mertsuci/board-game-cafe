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
    def create_session(table_fee=0.0, food_drink_fee=0.0, damage_fee=0.0):
        sql = """
            INSERT INTO SESSION (session_id, food_beverage_fee, damage_fee, table_fee)
            VALUES (
                (SELECT COALESCE(MAX(session_id), 0) + 1 FROM SESSION),
                %s,
                %s,
                %s
            )
        """
        execute_write(sql, [food_drink_fee, damage_fee, table_fee])
        created = execute_read("SELECT MAX(session_id) AS session_id FROM SESSION")
        return created[0]["session_id"] if created else None

    @staticmethod
    def create_time_slot(start_hour, end_hour, slot_date, branch_id, table_id, customer_id, number_of_people):
        sql = """
            INSERT INTO TIME_SLOT (start_hour, end_hour, date, branch_id, table_id, user_id, number_of_people)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """
        return execute_write(sql, [start_hour, end_hour, slot_date, branch_id, table_id, customer_id, number_of_people])

    @staticmethod
    def book_session_slot(session_id, slot_date, start_hour, end_hour):
        sql = """
            INSERT INTO SESSION_BOOK_SLOT (start_hour, end_hour, date, session_id)
            VALUES (%s, %s, %s, %s)
        """
        return execute_write(sql, [start_hour, end_hour, slot_date, session_id])

    @staticmethod
    def create_reservation(customer_id, session_id, number_of_people):
        slot_sql = """
            SELECT start_hour, end_hour, date
            FROM SESSION_BOOK_SLOT
            WHERE session_id = %s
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
              AND user_id = %s
            LIMIT 1
        """
        slot = slots[0]
        return execute_write(
            update_sql,
            [number_of_people, slot["start_hour"], slot["end_hour"], slot["date"], customer_id],
        )

    @staticmethod
    def link_session_to_customer(customer_id, session_id, number_of_people):
        return ReservationRepository.create_reservation(customer_id, session_id, number_of_people)

    @staticmethod
    def delete_reservation(customer_id, session_id):
        slot_sql = """
            SELECT start_hour, end_hour, date
            FROM SESSION_BOOK_SLOT
            WHERE session_id = %s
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
              AND user_id = %s
            LIMIT 1
        """
        return execute_write(delete_slot_sql, [slot["start_hour"], slot["end_hour"], slot["date"], customer_id])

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
    def attach_game_copy_to_session(session_id, game_id, copy_id):
        insert_sql = """
            INSERT INTO SESSION_USE_COPY (session_id, game_id, copy_id)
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
