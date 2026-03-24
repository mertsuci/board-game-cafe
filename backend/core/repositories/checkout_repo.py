from core.database.db_manager import execute_read, execute_write


class CheckoutRepository:
    @staticmethod
    def get_session_bill(session_id):
        sql = """
            SELECT session_id,
                   food_beverage_fee,
                   damage_fee,
                   table_fee,
                   (food_beverage_fee + damage_fee + table_fee) AS total_bill
            FROM SESSION
            WHERE session_id = %s
        """
        rows = execute_read(sql, [session_id])
        return rows[0] if rows else None

    @staticmethod
    def add_incident(session_id, game_id, copy_id, description, fee):
        sql = """
            INSERT INTO GAME_CREATE_INCIDENT (game_id, copy_id, session_id, description, fee)
            VALUES (%s, %s, %s, %s, %s)
        """
        return execute_write(sql, [game_id, copy_id, session_id, description, fee])

    @staticmethod
    def update_food_beverage_fee(session_id, food_beverage_fee):
        sql = "UPDATE SESSION SET food_beverage_fee = %s WHERE session_id = %s"
        return execute_write(sql, [food_beverage_fee, session_id])

    @staticmethod
    def update_damage_fee(session_id, damage_fee):
        sql = "UPDATE SESSION SET damage_fee = %s WHERE session_id = %s"
        return execute_write(sql, [damage_fee, session_id])

    @staticmethod
    def update_table_fee(session_id, table_fee):
        sql = "UPDATE SESSION SET table_fee = %s WHERE session_id = %s"
        return execute_write(sql, [table_fee, session_id])

    @staticmethod
    def calculate_total_bill(session_id):
        sql = """
            SELECT
                session_id,
                food_beverage_fee,
                damage_fee,
                table_fee,
                (food_beverage_fee + damage_fee + table_fee) AS calculated_total
            FROM SESSION
            WHERE session_id = %s
        """
        rows = execute_read(sql, [session_id])
        return rows[0] if rows else None

    @staticmethod
    def apply_calculated_total_bill(session_id):
        calculated = CheckoutRepository.calculate_total_bill(session_id)
        return 1 if calculated else 0
