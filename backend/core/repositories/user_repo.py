from core.database.db_manager import execute_read, execute_write


class UserRepository:
    @staticmethod
    def get_user_by_email(email):
        sql = """
            SELECT
                s.user_id AS id,
                s.full_name AS username,
                s.email,
                s.password_hash AS password,
                c.loyality_point,
                c.tier_id,
                CASE
                    WHEN o.user_id IS NOT NULL THEN 'OWNER'
                    WHEN e.user_id IS NOT NULL THEN 'EMPLOYEE'
                    WHEN c.user_id IS NOT NULL THEN 'CUSTOMER'
                    WHEN s.user_id IS NOT NULL THEN 'STAFF'
                    ELSE 'USER'
                END AS role
            FROM STAFF s
            LEFT JOIN CUSTOMER c ON s.user_id = c.user_id
            LEFT JOIN OWNER o ON s.user_id = o.user_id
            LEFT JOIN EMPLOYEE e ON s.user_id = e.user_id
            WHERE s.email = %s
        """
        results = execute_read(sql, [email])
        return results[0] if results else None

    @staticmethod
    def get_user_by_username(username):
        sql = "SELECT user_id AS id, full_name AS username, email, password_hash AS password FROM STAFF WHERE full_name = %s"
        results = execute_read(sql, [username])
        return results[0] if results else None

    @staticmethod
    def is_email_registered(email):
        sql = "SELECT user_id FROM STAFF WHERE email = %s"
        return len(execute_read(sql, [email])) > 0

    @staticmethod
    def create_user(username, email, hashed_password):
        insert_staff_sql = """
            INSERT INTO STAFF (user_id, full_name, email, password_hash, phone, registration_date, hire_date, iban, branch_id)
            VALUES ((SELECT COALESCE(MAX(user_id), 0) + 1 FROM STAFF), %s, %s, %s, NULL, CURDATE(), NULL, NULL, NULL)
        """
        execute_write(insert_staff_sql, [username, email, hashed_password])

        create_customer_sql = """
            INSERT INTO CUSTOMER (user_id, match_id, tournament_id, loyality_point, tier_id)
            SELECT user_id, NULL, NULL, 0, NULL
            FROM STAFF
            WHERE email = %s
              AND user_id NOT IN (SELECT user_id FROM CUSTOMER)
        """
        execute_write(create_customer_sql, [email])

        created = UserRepository.get_user_by_email(email)
        return created["id"] if created else None

    @staticmethod
    def update_password(user_id, new_password):
        sql = "UPDATE STAFF SET password_hash = %s WHERE user_id = %s"
        return execute_write(sql, [new_password, user_id])

    @staticmethod
    def delete_account(user_id):
        execute_write("DELETE FROM CUSTOMER WHERE user_id = %s", [user_id])
        execute_write("DELETE FROM EMPLOYEE WHERE user_id = %s", [user_id])
        execute_write("DELETE FROM OWNER WHERE user_id = %s", [user_id])
        affected = execute_write("DELETE FROM STAFF WHERE user_id = %s", [user_id])
        return affected

    @staticmethod
    def get_user_role_profile(user_id):
        sql = """
            SELECT
                s.user_id,
                s.full_name,
                s.email,
                c.loyality_point,
                c.tier_id,
                s.branch_id,
                e.role AS employee_role,
                o.owner_percentage,
                CASE
                    WHEN o.user_id IS NOT NULL THEN 'OWNER'
                    WHEN e.user_id IS NOT NULL THEN 'EMPLOYEE'
                    WHEN s.user_id IS NOT NULL THEN 'STAFF'
                    WHEN c.user_id IS NOT NULL THEN 'CUSTOMER'
                    ELSE 'USER'
                END AS role
            FROM STAFF s
            LEFT JOIN CUSTOMER c ON s.user_id = c.user_id
            LEFT JOIN EMPLOYEE e ON s.user_id = e.user_id
            LEFT JOIN OWNER o ON s.user_id = o.user_id
            WHERE s.user_id = %s
        """
        results = execute_read(sql, [user_id])
        return results[0] if results else None