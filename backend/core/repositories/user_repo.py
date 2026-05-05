from core.database.db_manager import execute_read, execute_write
import secrets
from datetime import datetime, timedelta

class UserRepository:
    # 1. DATA RETRIEVAL (SELECT)
    @staticmethod
    def get_user_by_email(email):
        sql = "SELECT id, username, email, password FROM users WHERE email = %s"
        results = execute_read(sql, [email])
        return results[0] if results else None
    
    @staticmethod
    def get_user_by_username(username):
        sql = "SELECT id, username, email, password FROM users WHERE username = %s"
        results = execute_read(sql, [username])
        return results[0] if results else None
    
    @staticmethod
    def get_user_by_id(user_id):
        sql = "SELECT id, username, email, password FROM users WHERE id = %s"
        results = execute_read(sql, [user_id])
        return results[0] if results else None

    @staticmethod
    def get_user_role(user_id):
        """Determine user role by checking subtype tables in order: admin > employee > staff > customer"""
        # Check if admin
        admin_sql = "SELECT user_id FROM admins WHERE user_id = %s"
        if execute_read(admin_sql, [user_id]):
            return "admin"
        
        # Check if employee
        employee_sql = "SELECT user_id FROM employees WHERE user_id = %s"
        if execute_read(employee_sql, [user_id]):
            return "employee"
        
        # Check if staff
        staff_sql = "SELECT user_id FROM staff WHERE user_id = %s"
        if execute_read(staff_sql, [user_id]):
            return "staff"
        
        # Default to customer
        return "customer"

    @staticmethod
    def get_staff_invitation(token):
        """Get staff invitation by token"""
        sql = "SELECT id, email, role, token, expires_at, accepted FROM staff_invitations WHERE token = %s"
        results = execute_read(sql, [token])
        return results[0] if results else None

    @staticmethod
    def get_invitation_by_email(email):
        """Get invitation by email"""
        sql = "SELECT id, email, role, token, expires_at, accepted FROM staff_invitations WHERE email = %s AND accepted = 0"
        results = execute_read(sql, [email])
        return results[0] if results else None
    
    # 2. DATA MODIFICATION (INSERT)
    @staticmethod
    def create_user(username, email, hashed_password):
        """Create user and automatically add to customers table"""
        sql = "INSERT INTO users (username, email, password) VALUES (%s, %s, %s)"
        result = execute_write(sql, [username, email, hashed_password])
        
        if result > 0:
            # Get the newly created user ID
            user = UserRepository.get_user_by_email(email)
            if user:
                # Create corresponding customer record
                customer_sql = "INSERT INTO customers (user_id) VALUES (%s)"
                execute_write(customer_sql, [user['id']])
                return user['id']
        return None

    @staticmethod
    def create_staff_invitation(email, role):
        """Create a staff invitation with token"""
        token = secrets.token_urlsafe(32)
        expires_at = datetime.now() + timedelta(days=7)  # Token expires in 7 days
        
        sql = "INSERT INTO staff_invitations (email, role, token, expires_at, accepted) VALUES (%s, %s, %s, %s, 0)"
        result = execute_write(sql, [email, role, token, expires_at])
        
        if result > 0:
            return token
        return None

    @staticmethod
    def assign_staff_role(user_id, role):
        """Assign admin or employee role to a user"""
        # First, ensure user is in staff table
        staff_sql = "INSERT IGNORE INTO staff (user_id) VALUES (%s)"
        execute_write(staff_sql, [user_id])
        
        if role == "admin":
            admin_sql = "INSERT IGNORE INTO admins (user_id) VALUES (%s)"
            return execute_write(admin_sql, [user_id]) > 0
        elif role == "employee":
            employee_sql = "INSERT IGNORE INTO employees (user_id) VALUES (%s)"
            return execute_write(employee_sql, [user_id]) > 0
        
        return False

    # 3. DATA MODIFICATION (UPDATE)
    @staticmethod
    def update_password(user_id, new_password):
        sql = "UPDATE users SET password = %s WHERE id = %s"
        return execute_write(sql, [new_password, user_id])

    @staticmethod
    def mark_invitation_accepted(token):
        """Mark staff invitation as accepted"""
        sql = "UPDATE staff_invitations SET accepted = 1 WHERE token = %s"
        return execute_write(sql, [token]) > 0

    # 4. DATA MODIFICATION (DELETE)
    @staticmethod
    def delete_account(user_id):
        sql = "DELETE FROM users WHERE id = %s"
        return execute_write(sql, [user_id])