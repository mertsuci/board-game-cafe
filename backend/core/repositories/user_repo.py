from core.database.db_manager import execute_read, execute_write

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
    
    # 2. DATA MODIFICATION (INSERT)
    @staticmethod
    def create_user(username, email, hashed_password):
        sql = "INSERT INTO users (username, email, password) VALUES (%s, %s, %s)"
        return execute_write(sql, [username, email, hashed_password])

    # 3. DATA MODIFICATION (UPDATE)
    @staticmethod
    def update_password(user_id, new_password):
        sql = "UPDATE users SET password = %s WHERE id = %s"
        return execute_write(sql, [new_password, user_id])

    # 4. DATA MODIFICATION (DELETE)
    @staticmethod
    def delete_account(user_id):
        sql = "DELETE FROM users WHERE id = %s"
        return execute_write(sql, [user_id])