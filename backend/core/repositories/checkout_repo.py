from core.database.db_manager import execute_read, execute_write


class CheckoutRepository:
    @staticmethod
    def get_session_bill(session_id):
        sql = """
            SELECT session_id, bill, food_drink_fee, damage_fee, table_fee
            FROM SESSION
            WHERE session_id = %s
        """
        rows = execute_read(sql, [session_id])
        return rows[0] if rows else None

    @staticmethod
    def add_incident(session_id, game_id, copy_id, description, fee):
        sql = """
            INSERT INTO CREATE_INCIDENT (session_id, game_id, copy_id, description, fee)
            VALUES (%s, %s, %s, %s, %s)
        """
        return execute_write(sql, [session_id, game_id, copy_id, description, fee])

    @staticmethod
    def update_damage_fee(session_id, damage_fee):
        sql = "UPDATE SESSION SET damage_fee = %s WHERE session_id = %s"
        return execute_write(sql, [damage_fee, session_id])

    @staticmethod
    def update_total_bill(session_id, bill):
        sql = "UPDATE SESSION SET bill = %s WHERE session_id = %s"
        return execute_write(sql, [bill, session_id])

    @staticmethod
    def calculate_total_bill(session_id):
        sql = """
            SELECT
                session_id,
                table_fee,
                food_drink_fee,
                damage_fee,
                (table_fee + food_drink_fee + damage_fee) AS calculated_total
            FROM `SESSION`
            WHERE session_id = %s
        """
        rows = execute_read(sql, [session_id])
        return rows[0] if rows else None

    @staticmethod
    def apply_calculated_total_bill(session_id):
        sql = """
            UPDATE `SESSION`
            SET bill = table_fee + food_drink_fee + damage_fee
            WHERE session_id = %s
        """
        return execute_write(sql, [session_id])
