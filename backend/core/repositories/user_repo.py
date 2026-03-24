from core.database.db_manager import execute_read, execute_write


class UserRepository:
    @staticmethod
    def get_user_by_email(email):
        sql = """
            SELECT
                u.user_id AS id,
                u.full_name AS username,
                u.email,
                u.password_hash AS password,
                c.loyalty_point,
                c.tier_id,
                CASE
                    WHEN o.user_id IS NOT NULL THEN 'OWNER'
                    WHEN e.user_id IS NOT NULL THEN 'EMPLOYEE'
                    WHEN s.user_id IS NOT NULL THEN 'STAFF'
                    WHEN c.user_id IS NOT NULL THEN 'CUSTOMER'
                    ELSE 'USER'
                END AS role
            FROM `USER` u
            LEFT JOIN CUSTOMER c ON u.user_id = c.user_id
            LEFT JOIN STAFF s ON u.user_id = s.user_id
            LEFT JOIN OWNER o ON u.user_id = o.user_id
            LEFT JOIN EMPLOYEE e ON u.user_id = e.user_id
            WHERE u.email = %s
        """
        results = execute_read(sql, [email])
        if results:
            return results[0]

        legacy_sql = "SELECT id, username, email, password, 'LEGACY_CUSTOMER' AS role FROM users WHERE email = %s"
        legacy_results = execute_read(legacy_sql, [email])
        return legacy_results[0] if legacy_results else None

    @staticmethod
    def get_user_by_username(username):
        sql = "SELECT user_id AS id, full_name AS username, email, password_hash AS password FROM `USER` WHERE full_name = %s"
        results = execute_read(sql, [username])
        if results:
            return results[0]

        legacy_sql = "SELECT id, username, email, password FROM users WHERE username = %s"
        legacy_results = execute_read(legacy_sql, [username])
        return legacy_results[0] if legacy_results else None

    @staticmethod
    def is_email_registered(email):
        sql = "SELECT user_id FROM `USER` WHERE email = %s"
        if execute_read(sql, [email]):
            return True

        legacy_sql = "SELECT id FROM users WHERE email = %s"
        return len(execute_read(legacy_sql, [email])) > 0

    @staticmethod
    def create_user(username, email, hashed_password):
        insert_user_sql = """
            INSERT INTO `USER` (user_id, full_name, email, password_hash, phone, registration_date)
            VALUES ((SELECT COALESCE(MAX(user_id), 0) + 1 FROM `USER`), %s, %s, %s, NULL, CURDATE())
        """
        execute_write(insert_user_sql, [username, email, hashed_password])

        create_customer_sql = """
            INSERT INTO CUSTOMER (user_id, loyalty_point, tier_id)
            SELECT user_id, 0, NULL
            FROM `USER`
            WHERE email = %s
              AND user_id NOT IN (SELECT user_id FROM CUSTOMER)
        """
        execute_write(create_customer_sql, [email])

        insert_legacy_sql = """
            INSERT INTO users (username, email, password)
            SELECT %s, %s, %s
            FROM DUAL
            WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = %s)
        """
        execute_write(insert_legacy_sql, [username, email, hashed_password, email])

        created = UserRepository.get_user_by_email(email)
        return created["id"] if created else None

    @staticmethod
    def update_password(user_id, new_password):
        sql = "UPDATE `USER` SET password_hash = %s WHERE user_id = %s"
        affected_main = execute_write(sql, [new_password, user_id])

        sync_legacy_sql = """
            UPDATE users legacy
            JOIN `USER` u ON legacy.email = u.email
            SET legacy.password = %s
            WHERE u.user_id = %s
        """
        execute_write(sync_legacy_sql, [new_password, user_id])
        return affected_main

    @staticmethod
    def delete_account(user_id):
        email_lookup = execute_read("SELECT email FROM `USER` WHERE user_id = %s", [user_id])
        user_email = email_lookup[0]["email"] if email_lookup else None

        execute_write("DELETE FROM CUSTOMER WHERE user_id = %s", [user_id])
        execute_write("DELETE FROM EMPLOYEE WHERE user_id = %s", [user_id])
        execute_write("DELETE FROM OWNER WHERE user_id = %s", [user_id])
        execute_write("DELETE FROM STAFF WHERE user_id = %s", [user_id])
        affected = execute_write("DELETE FROM `USER` WHERE user_id = %s", [user_id])

        if user_email:
            execute_write("DELETE FROM users WHERE email = %s", [user_email])

        return affected

    @staticmethod
    def get_user_role_profile(user_id):
        sql = """
            SELECT
                u.user_id,
                u.full_name,
                u.email,
                c.loyalty_point,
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
            FROM `USER` u
            LEFT JOIN CUSTOMER c ON u.user_id = c.user_id
            LEFT JOIN STAFF s ON u.user_id = s.user_id
            LEFT JOIN EMPLOYEE e ON u.user_id = e.user_id
            LEFT JOIN OWNER o ON u.user_id = o.user_id
            WHERE u.user_id = %s
        """
        results = execute_read(sql, [user_id])
        return results[0] if results else None