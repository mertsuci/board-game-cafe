from core.database.db_manager import execute_read, execute_write


class EmployeeRepository:
    @staticmethod
    def list_employees():
        sql = """
            SELECT
                s.user_id,
                s.full_name,
                s.email,
                s.phone,
                s.registration_date,
                e.role AS position,
                e.shift,
                e.max_weekly_hours,
                e.hourly_rate
            FROM STAFF s
            JOIN EMPLOYEE e ON e.user_id = s.user_id
            ORDER BY s.full_name
        """
        return execute_read(sql)

    @staticmethod
    def list_employee_candidates():
        sql = """
            SELECT
                s.user_id,
                s.full_name,
                s.email,
                s.phone,
                s.registration_date
            FROM STAFF s
            LEFT JOIN EMPLOYEE e ON e.user_id = s.user_id
            LEFT JOIN OWNER o ON o.user_id = s.user_id
            WHERE e.user_id IS NULL
              AND o.user_id IS NULL
            ORDER BY s.full_name
        """
        return execute_read(sql)

    @staticmethod
    def get_employee_profile(user_id):
        sql = """
            SELECT
                s.user_id,
                s.full_name,
                s.email,
                s.phone,
                s.registration_date,
                s.branch_id,
                e.role AS position,
                e.shift,
                e.max_weekly_hours,
                e.hourly_rate
            FROM STAFF s
            JOIN EMPLOYEE e ON e.user_id = s.user_id
            WHERE s.user_id = %s
        """
        rows = execute_read(sql, [user_id])
        return rows[0] if rows else None

    @staticmethod
    def list_employee_shifts(user_id):
        sql = """
            SELECT shift_id, day_of_week, start_time, end_time
            FROM EMPLOYEE_SHIFT
            WHERE user_id = %s
            ORDER BY day_of_week, start_time
        """
        return execute_read(sql, [user_id])

    @staticmethod
    def add_employee_shift(user_id, day_of_week, start_time, end_time):
        sql = """
            INSERT INTO EMPLOYEE_SHIFT (shift_id, user_id, day_of_week, start_time, end_time)
            VALUES ((SELECT COALESCE(MAX(shift_id), 0) + 1 FROM EMPLOYEE_SHIFT), %s, %s, %s, %s)
        """
        return execute_write(sql, [user_id, day_of_week, start_time, end_time])

    @staticmethod
    def update_employee_shift(shift_id, day_of_week, start_time, end_time):
        sql = """
            UPDATE EMPLOYEE_SHIFT
            SET day_of_week = %s, start_time = %s, end_time = %s
            WHERE shift_id = %s
        """
        return execute_write(sql, [day_of_week, start_time, end_time, shift_id])

    @staticmethod
    def delete_employee_shift(shift_id):
        sql = "DELETE FROM EMPLOYEE_SHIFT WHERE shift_id = %s"
        return execute_write(sql, [shift_id])

    @staticmethod
    def remove_employee(user_id):
        execute_write("DELETE FROM EMPLOYEE_SHIFT WHERE user_id = %s", [user_id])
        execute_write("DELETE FROM EMPLOYEE_NOTIFICATION WHERE user_id = %s", [user_id])
        sql = "DELETE FROM EMPLOYEE WHERE user_id = %s"
        return execute_write(sql, [user_id])

    @staticmethod
    def list_notifications(user_id):
        sql = """
            SELECT notification_id,
                   notification_type,
                   title,
                   message,
                   priority,
                   is_read,
                   created_at
            FROM EMPLOYEE_NOTIFICATION
            WHERE user_id = %s
            ORDER BY created_at DESC
        """
        return execute_read(sql, [user_id])

    @staticmethod
    def create_notification(user_id, notification_type, title, message, priority):
        sql = """
            INSERT INTO EMPLOYEE_NOTIFICATION (
                notification_id,
                user_id,
                notification_type,
                title,
                message,
                priority,
                is_read
            )
            VALUES (
                (SELECT COALESCE(MAX(notification_id), 0) + 1 FROM EMPLOYEE_NOTIFICATION),
                %s,
                %s,
                %s,
                %s,
                %s,
                FALSE
            )
        """
        return execute_write(sql, [user_id, notification_type, title, message, priority])

    @staticmethod
    def mark_notification_read(notification_id):
        sql = "UPDATE EMPLOYEE_NOTIFICATION SET is_read = TRUE WHERE notification_id = %s"
        return execute_write(sql, [notification_id])

    @staticmethod
    def delete_notification(notification_id):
        sql = "DELETE FROM EMPLOYEE_NOTIFICATION WHERE notification_id = %s"
        return execute_write(sql, [notification_id])

    @staticmethod
    def clear_notifications(user_id):
        sql = "DELETE FROM EMPLOYEE_NOTIFICATION WHERE user_id = %s"
        return execute_write(sql, [user_id])
