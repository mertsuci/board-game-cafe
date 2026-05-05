from core.database.db_manager import execute_read, execute_write


class EmployeeRepository:
    @staticmethod
    def _next_shift_id():
        rows = execute_read("SELECT COALESCE(MAX(shift_id), 0) + 1 AS next_id FROM EMPLOYEE_SHIFT")
        return rows[0]["next_id"] if rows else 1

    @staticmethod
    def _next_notification_id():
        rows = execute_read("SELECT COALESCE(MAX(notification_id), 0) + 1 AS next_id FROM EMPLOYEE_NOTIFICATION")
        return rows[0]["next_id"] if rows else 1

    @staticmethod
    def _branch_name(branch_id):
        if not branch_id:
            return "Unassigned"
        rows = execute_read("SELECT name FROM BRANCH WHERE branch_id = %s", [branch_id])
        return rows[0]["name"] if rows else f"Branch #{branch_id}"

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
        shift_id = EmployeeRepository._next_shift_id()
        affected = execute_write(
            """
            INSERT INTO EMPLOYEE_SHIFT (shift_id, user_id, day_of_week, start_time, end_time)
            VALUES (%s, %s, %s, %s, %s)
            """,
            [shift_id, user_id, day_of_week, start_time, end_time],
        )
        if affected:
            EmployeeRepository.create_notification(
                user_id,
                "shift-assigned",
                "New Shift Assigned",
                f"You were assigned a shift on {day_of_week} from {start_time} to {end_time}.",
                "medium",
            )
        return affected

    @staticmethod
    def update_employee_profile(user_id, branch_id=None, phone=None):
        current_profile = EmployeeRepository.get_employee_profile(user_id)
        if not current_profile:
            return 0
        updates = []
        params = []
        if branch_id is not None:
            updates.append("branch_id = %s")
            params.append(branch_id)
        if phone is not None:
            updates.append("phone = %s")
            params.append(phone)
        if not updates:
            return 0
        params.append(user_id)
        affected = execute_write(f"UPDATE STAFF SET {', '.join(updates)} WHERE user_id = %s", params)
        if not affected:
            return affected

        change_messages = []
        if branch_id is not None and str(current_profile.get("branch_id") or "") != str(branch_id or ""):
            old_branch = EmployeeRepository._branch_name(current_profile.get("branch_id"))
            new_branch = EmployeeRepository._branch_name(branch_id)
            change_messages.append(f"Branch updated from {old_branch} to {new_branch}.")
        if phone is not None and (current_profile.get("phone") or "") != phone:
            change_messages.append(f"Phone updated to {phone or 'not provided'}.")
        if change_messages:
            EmployeeRepository.create_notification(
                user_id,
                "profile-update",
                "Profile Updated",
                " ".join(change_messages),
                "low",
            )
        return affected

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
        notification_id = EmployeeRepository._next_notification_id()
        return execute_write(
            """
            INSERT INTO EMPLOYEE_NOTIFICATION (
                notification_id,
                user_id,
                notification_type,
                title,
                message,
                priority,
                is_read
            )
            VALUES (%s, %s, %s, %s, %s, %s, FALSE)
            """,
            [notification_id, user_id, notification_type, title, message, priority],
        )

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
