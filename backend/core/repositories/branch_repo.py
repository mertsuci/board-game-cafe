from core.database.db_manager import execute_read


class BranchRepository:
    @staticmethod
    def list_branches():
        sql = """
            SELECT branch_id, name, address, phone, open_hour, close_hour
            FROM BRANCH
            ORDER BY name
        """
        return execute_read(sql)
