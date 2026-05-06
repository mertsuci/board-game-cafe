from core.database.db_manager import execute_read, execute_write
from core.repositories.customer_repo import CustomerRepository


class NutritionRepository:
    @staticmethod
    def _find_active_session_for_user(user_id):
        rows = execute_read(
            """
            SELECT sb.session_id
            FROM TIME_SLOT t
            JOIN SESSION_BOOK_SLOT sb
              ON sb.start_hour = t.start_hour
             AND sb.end_hour = t.end_hour
             AND sb.date = t.date
             AND sb.branch_id = t.branch_id
             AND sb.table_id = t.table_id
            LEFT JOIN SESSION_STATUS ss ON ss.session_id = sb.session_id
            WHERE t.user_id = %s
              AND COALESCE(ss.status, 'booked') IN ('booked', 'checked-in')
            ORDER BY
              CASE COALESCE(ss.status, 'booked') WHEN 'checked-in' THEN 0 ELSE 1 END,
              t.date DESC,
              t.start_hour DESC,
              sb.session_id DESC
            LIMIT 1
            """,
            [user_id],
        )
        return rows[0]["session_id"] if rows else None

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
    def filter_beverage(temperature=None, size=None):
        sql = """
            SELECT n.item_id, n.name, n.price, n.description, b.temperature, b.size
            FROM NUTRITION n
            JOIN BEVERAGE b ON n.item_id = b.item_id
            WHERE n.is_available = TRUE
        """
        params = []

        if temperature:
            sql += " AND b.temperature = %s"
            params.append(temperature)

        if size:
            sql += " AND b.size = %s"
            params.append(size)

        sql += " ORDER BY n.name"
        return execute_read(sql, params)

    @staticmethod
    def create_order(order_id, order_status, total_price, timestamp_value, customer_id):
        if order_id is None:
            next_row = execute_read("SELECT COALESCE(MAX(order_id), 0) + 1 AS next_id FROM ORDER_ENTITY")
            order_id = next_row[0]["next_id"] if next_row else 1

        sql = """
            INSERT INTO ORDER_ENTITY (order_id, user_id, order_status, total_price, timestamp)
            VALUES (%s, %s, %s, %s, %s)
        """
        affected = execute_write(sql, [order_id, customer_id, order_status, total_price, timestamp_value])
        return {"affected_rows": affected, "order_id": order_id}

    @staticmethod
    def add_order_item(order_id, item_id, quantity):
        sql = """
            INSERT INTO ORDER_NUTRITION (order_id, item_id, quantity)
            VALUES (%s, %s, %s)
        """
        return execute_write(sql, [order_id, item_id, quantity])

    @staticmethod
    def update_item_availability(item_id, is_available):
        sql = "UPDATE NUTRITION SET is_available = %s WHERE item_id = %s"
        return execute_write(sql, [is_available, item_id])

    @staticmethod
    def get_order_details(order_id):
        sql = """
            SELECT
                o.order_id,
                o.order_status,
                o.total_price,
                o.timestamp,
                o.user_id,
                ont.item_id,
                n.name AS item_name,
                n.price AS unit_price,
                ont.quantity,
                (n.price * ont.quantity) AS line_total
            FROM ORDER_ENTITY o
            LEFT JOIN ORDER_NUTRITION ont ON o.order_id = ont.order_id
            LEFT JOIN NUTRITION n ON ont.item_id = n.item_id
            WHERE o.order_id = %s
            ORDER BY ont.item_id
        """
        return execute_read(sql, [order_id])

    @staticmethod
    def list_orders_by_user(user_id):
        sql = """
            SELECT
                o.order_id,
                o.order_status,
                o.total_price,
                o.timestamp,
                GROUP_CONCAT(CONCAT(n.name, ' x', ont.quantity) ORDER BY n.name SEPARATOR ', ') AS items_summary
            FROM ORDER_ENTITY o
            LEFT JOIN ORDER_NUTRITION ont ON ont.order_id = o.order_id
            LEFT JOIN NUTRITION n ON n.item_id = ont.item_id
            WHERE o.user_id = %s
            GROUP BY o.order_id, o.order_status, o.total_price, o.timestamp
            ORDER BY o.timestamp DESC, o.order_id DESC
        """
        return execute_read(sql, [user_id])

    @staticmethod
    def calculate_order_total(order_id):
        sql = """
            SELECT
                ont.order_id,
                COALESCE(SUM(ont.quantity * n.price), 0) AS calculated_total
            FROM ORDER_NUTRITION ont
            JOIN NUTRITION n ON ont.item_id = n.item_id
            WHERE ont.order_id = %s
            GROUP BY ont.order_id
        """
        rows = execute_read(sql, [order_id])
        if rows:
            return rows[0]
        return {"order_id": order_id, "calculated_total": 0}

    @staticmethod
    def update_order_total_price(order_id):
        sql = """
            UPDATE ORDER_ENTITY o
            LEFT JOIN (
                SELECT ont.order_id, COALESCE(SUM(ont.quantity * n.price), 0) AS total
                FROM ORDER_NUTRITION ont
                JOIN NUTRITION n ON ont.item_id = n.item_id
                WHERE ont.order_id = %s
                GROUP BY ont.order_id
            ) calc ON o.order_id = calc.order_id
            SET o.total_price = COALESCE(calc.total, 0)
            WHERE o.order_id = %s
        """
        affected = execute_write(sql, [order_id, order_id])
        order_rows = execute_read("SELECT user_id, total_price, order_status FROM ORDER_ENTITY WHERE order_id = %s", [order_id])
        if order_rows and order_rows[0]["order_status"] == "created":
            order = order_rows[0]
            earned_points = max(int(float(order["total_price"] or 0) // 20), 1)
            CustomerRepository.add_loyalty_points(
                order["user_id"],
                earned_points,
                "Food Order",
                f"Placed order #{order_id}",
            )
            execute_write("UPDATE ORDER_ENTITY SET order_status = %s WHERE order_id = %s", ["placed", order_id])
            session_id = NutritionRepository._find_active_session_for_user(order["user_id"])
            if session_id:
                execute_write(
                    """
                    UPDATE SESSION
                    SET food_beverage_fee = COALESCE(food_beverage_fee, 0) + %s
                    WHERE session_id = %s
                    """,
                    [order["total_price"], session_id],
                )
        return affected
