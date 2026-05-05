from core.database.db_manager import execute_read, execute_write


class CheckoutRepository:
    @staticmethod
    def list_session_bills():
        sql = """
            SELECT
                s.session_id,
                s.food_beverage_fee,
                s.damage_fee,
                s.table_fee,
                (s.food_beverage_fee + s.damage_fee + s.table_fee) AS total_bill,
                t.date,
                t.start_hour,
                t.end_hour,
                t.branch_id,
                t.table_id,
                b.name AS branch_name,
                st.full_name AS customer_name
            FROM SESSION s
            LEFT JOIN SESSION_BOOK_SLOT sb ON sb.session_id = s.session_id
            LEFT JOIN TIME_SLOT t
              ON t.start_hour = sb.start_hour
             AND t.end_hour = sb.end_hour
             AND t.date = sb.date
            LEFT JOIN BRANCH b ON b.branch_id = t.branch_id
            LEFT JOIN STAFF st ON st.user_id = t.user_id
            ORDER BY t.date DESC, t.start_hour DESC, s.session_id DESC
        """
        return execute_read(sql)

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
        affected = execute_write(sql, [game_id, copy_id, session_id, description, fee])
        CheckoutRepository.sync_damage_fee(session_id)
        return affected

    @staticmethod
    def list_incidents(session_id=None):
        sql = """
            SELECT
                i.game_id,
                i.copy_id,
                i.session_id,
                i.description,
                i.fee,
                g.name AS game_name,
                t.date,
                t.start_hour,
                t.end_hour,
                t.table_id,
                b.name AS branch_name,
                st.full_name AS customer_name
            FROM GAME_CREATE_INCIDENT i
            JOIN GAME g ON g.game_id = i.game_id
            LEFT JOIN SESSION_BOOK_SLOT sb ON sb.session_id = i.session_id
            LEFT JOIN TIME_SLOT t
              ON t.start_hour = sb.start_hour
             AND t.end_hour = sb.end_hour
             AND t.date = sb.date
            LEFT JOIN BRANCH b ON b.branch_id = t.branch_id
            LEFT JOIN STAFF st ON st.user_id = t.user_id
        """
        params = []
        if session_id:
            sql += " WHERE i.session_id = %s"
            params.append(session_id)
        sql += " ORDER BY t.date DESC, t.start_hour DESC, i.session_id DESC"
        return execute_read(sql, params)

    @staticmethod
    def delete_incident(session_id, game_id, copy_id):
        sql = """
            DELETE FROM GAME_CREATE_INCIDENT
            WHERE session_id = %s AND game_id = %s AND copy_id = %s
        """
        affected = execute_write(sql, [session_id, game_id, copy_id])
        CheckoutRepository.sync_damage_fee(session_id)
        return affected

    @staticmethod
    def update_food_beverage_fee(session_id, food_beverage_fee):
        sql = "UPDATE SESSION SET food_beverage_fee = %s WHERE session_id = %s"
        return execute_write(sql, [food_beverage_fee, session_id])

    @staticmethod
    def update_damage_fee(session_id, damage_fee):
        sql = "UPDATE SESSION SET damage_fee = %s WHERE session_id = %s"
        return execute_write(sql, [damage_fee, session_id])

    @staticmethod
    def sync_damage_fee(session_id):
        sql = """
            UPDATE SESSION s
            LEFT JOIN (
                SELECT session_id, COALESCE(SUM(fee), 0) AS total_damage_fee
                FROM GAME_CREATE_INCIDENT
                WHERE session_id = %s
                GROUP BY session_id
            ) incident_sum ON incident_sum.session_id = s.session_id
            SET s.damage_fee = COALESCE(incident_sum.total_damage_fee, 0)
            WHERE s.session_id = %s
        """
        return execute_write(sql, [session_id, session_id])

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
