from core.database.db_manager import execute_read, execute_write
import secrets
from datetime import datetime, timedelta
from django.contrib.auth.hashers import make_password

class UserRepository:
    # 1. DATA RETRIEVAL (SELECT)
    @staticmethod
    def get_user_by_email(email):
        sql = "SELECT user_id, full_name, email, password_hash FROM STAFF WHERE email = %s"
        results = execute_read(sql, [email])
        return results[0] if results else None
    
    @staticmethod
    def get_user_by_username(username):
        sql = "SELECT user_id, full_name, email, password_hash FROM STAFF WHERE full_name = %s"
        results = execute_read(sql, [username])
        return results[0] if results else None
    
    @staticmethod
    def get_user_by_id(user_id):
        sql = "SELECT user_id, full_name, email, password_hash FROM STAFF WHERE user_id = %s"
        results = execute_read(sql, [user_id])
        return results[0] if results else None

    @staticmethod
    def get_user_role(user_id):
        """Determine user role by checking subtype tables in order: admin > employee > staff > customer"""
        owner_sql = "SELECT user_id FROM OWNER WHERE user_id = %s"
        if execute_read(owner_sql, [user_id]):
            return "admin"

        employee_sql = "SELECT user_id FROM EMPLOYEE WHERE user_id = %s"
        if execute_read(employee_sql, [user_id]):
            return "employee"

        customer_sql = "SELECT user_id FROM CUSTOMER WHERE user_id = %s"
        if execute_read(customer_sql, [user_id]):
            return "customer"

        staff_sql = "SELECT user_id FROM STAFF WHERE user_id = %s"
        if execute_read(staff_sql, [user_id]):
            return "staff"

        return "user"

    @staticmethod
    def get_staff_invitation(token):
        """Get staff invitation by token"""
        sql = "SELECT id, email, role, token, expires_at, accepted FROM STAFF_INVITATIONS WHERE token = %s"
        results = execute_read(sql, [token])
        return results[0] if results else None

    @staticmethod
    def get_invitation_by_email(email):
        """Get invitation by email"""
        sql = "SELECT id, email, role, token, expires_at, accepted FROM STAFF_INVITATIONS WHERE email = %s AND accepted = 0"
        results = execute_read(sql, [email])
        return results[0] if results else None
    
    # 2. DATA MODIFICATION (INSERT)
    @staticmethod
    def create_user(username, email, hashed_password):
        """Create user and automatically add to customers table"""
        next_id_row = execute_read("SELECT COALESCE(MAX(user_id), 0) + 1 AS next_id FROM STAFF")
        next_id = next_id_row[0]["next_id"] if next_id_row else 1

        insert_sql = """
            INSERT INTO STAFF (
                user_id,
                full_name,
                email,
                password_hash,
                phone,
                registration_date,
                hire_date,
                iban,
                branch_id
            )
            VALUES (%s, %s, %s, %s, NULL, CURDATE(), NULL, NULL, NULL)
        """
        result = execute_write(insert_sql, [next_id, username, email, hashed_password])

        if result > 0:
            user = UserRepository.get_user_by_email(email)
            if user:
                customer_sql = """
                    INSERT INTO CUSTOMER (user_id, match_id, tournament_id, loyality_point, tier_id)
                    SELECT user_id, NULL, NULL, 0, NULL
                    FROM STAFF
                    WHERE email = %s
                      AND user_id NOT IN (SELECT user_id FROM CUSTOMER)
                """
                execute_write(customer_sql, [email])
                return user['user_id']
        return None

    @staticmethod
    def create_staff_invitation(email, role):
        """Create a staff invitation with token"""
        token = secrets.token_urlsafe(32)
        expires_at = datetime.now() + timedelta(days=7)  # Token expires in 7 days

        sql = "INSERT INTO STAFF_INVITATIONS (email, role, token, expires_at, accepted) VALUES (%s, %s, %s, %s, 0)"
        result = execute_write(sql, [email, role, token, expires_at])
        
        if result > 0:
            return token
        return None

    @staticmethod
    def assign_staff_role(user_id, role):
        """Assign admin or employee role to a user"""
        if role == "admin":
            admin_sql = "INSERT IGNORE INTO OWNER (user_id, owner_percentage) VALUES (%s, 0)"
            return execute_write(admin_sql, [user_id]) > 0
        if role == "employee":
            employee_sql = "INSERT IGNORE INTO EMPLOYEE (user_id, shift, role, max_weekly_hours, hourly_rate) VALUES (%s, NULL, NULL, NULL, NULL)"
            return execute_write(employee_sql, [user_id]) > 0

        return False

    # 3. DATA MODIFICATION (UPDATE)
    @staticmethod
    def update_password(user_id, new_password):
        hashed_password = make_password(new_password)
        sql = "UPDATE STAFF SET password_hash = %s WHERE user_id = %s"
        return execute_write(sql, [hashed_password, user_id])

    @staticmethod
    def mark_invitation_accepted(token):
        """Mark staff invitation as accepted"""
        sql = "UPDATE STAFF_INVITATIONS SET accepted = 1 WHERE token = %s"
        return execute_write(sql, [token]) > 0

    # 4. DATA MODIFICATION (DELETE)
    @staticmethod
    def delete_account(user_id):
        execute_write("DELETE FROM CUSTOMER WHERE user_id = %s", [user_id])
        execute_write("DELETE FROM EMPLOYEE WHERE user_id = %s", [user_id])
        execute_write("DELETE FROM OWNER WHERE user_id = %s", [user_id])
        return execute_write("DELETE FROM STAFF WHERE user_id = %s", [user_id])