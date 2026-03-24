from core.database.db_manager import execute_read, execute_write


class NutritionRepository:
    @staticmethod
    def list_available_items():
        sql = """
            SELECT n.item_id, n.name, n.price, n.description, n.is_available,
                   f.category, f.is_vegan,
                   b.temperature, b.size
            FROM NUTRITION n
            LEFT JOIN FOOD f ON n.item_id = f.item_id
            LEFT JOIN BEVERAGE b ON n.item_id = b.item_id
            WHERE n.is_available = TRUE
            ORDER BY n.name
        """
        return execute_read(sql)

    @staticmethod
    def filter_food(category=None, is_vegan=None):
        sql = """
            SELECT n.item_id, n.name, n.price, n.description, f.category, f.is_vegan
            FROM NUTRITION n
            JOIN FOOD f ON n.item_id = f.item_id
            WHERE n.is_available = TRUE
        """
        params = []

        if category:
            sql += " AND f.category = %s"
            params.append(category)

        if is_vegan is not None:
            sql += " AND f.is_vegan = %s"
            params.append(is_vegan)

        sql += " ORDER BY n.name"
        return execute_read(sql, params)

    @staticmethod
    def create_order(order_id, order_status, total_price, timestamp_value, customer_id):
        sql = """
            INSERT INTO ORDER_ENTITY (order_id, order_status, total_price, timestamp, customer_id)
            VALUES (%s, %s, %s, %s, %s)
        """
        return execute_write(sql, [order_id, order_status, total_price, timestamp_value, customer_id])

    @staticmethod
    def add_order_item(order_id, item_id, quantity):
        sql = """
            INSERT INTO ORDER_ITEM (order_id, item_id, quantity)
            VALUES (%s, %s, %s)
        """
        return execute_write(sql, [order_id, item_id, quantity])

    @staticmethod
    def update_item_availability(item_id, is_available):
        sql = "UPDATE NUTRITION SET is_available = %s WHERE item_id = %s"
        return execute_write(sql, [is_available, item_id])
