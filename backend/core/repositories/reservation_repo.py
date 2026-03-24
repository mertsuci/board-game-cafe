from core.database.db_manager import execute_read, execute_write


class ReservationRepository:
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
    def create_reservation(customer_id, session_id, number_of_people):
        sql = """
            INSERT INTO RESERVE (customer_id, session_id, number_of_people)
            VALUES (%s, %s, %s)
        """
        return execute_write(sql, [customer_id, session_id, number_of_people])

    @staticmethod
    def delete_reservation(customer_id, session_id):
        sql = "DELETE FROM RESERVE WHERE customer_id = %s AND session_id = %s"
        return execute_write(sql, [customer_id, session_id])
