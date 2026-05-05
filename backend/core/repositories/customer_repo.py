from django.db import connection, transaction

from core.database.db_manager import execute_read, execute_write


class CustomerRepository:
    RESERVATION_POINTS = 20
    TOURNAMENT_JOIN_POINTS = 30
    RATING_POINTS = 5

    @staticmethod
    def get_loyalty_profile(user_id):
        sql = """
            SELECT
                c.user_id,
                c.loyality_point,
                c.tier_id,
                lt.tier_name,
                lt.discount_rate,
                lt.priority_access
            FROM CUSTOMER c
            LEFT JOIN LOYALITY_TIER lt ON lt.tier_id = c.tier_id
            WHERE c.user_id = %s
        """
        rows = execute_read(sql, [user_id])
        return rows[0] if rows else None

    @staticmethod
    def sync_customer_tier(user_id):
        sql = """
            UPDATE CUSTOMER c
            JOIN (
                SELECT tier_id
                FROM LOYALITY_TIER
                WHERE min_points <= (
                    SELECT loyality_point
                    FROM CUSTOMER
                    WHERE user_id = %s
                )
                ORDER BY min_points DESC
                LIMIT 1
            ) tier_choice ON 1 = 1
            SET c.tier_id = tier_choice.tier_id
            WHERE c.user_id = %s
        """
        return execute_write(sql, [user_id, user_id])

    @staticmethod
    def add_loyalty_points(user_id, point_change, transaction_name, reason):
        next_id_rows = execute_read(
            "SELECT COALESCE(MAX(transaction_id), 0) + 1 AS next_id FROM LOYALITY_TRANSACTION"
        )
        next_id = next_id_rows[0]["next_id"] if next_id_rows else 1

        execute_write(
            """
            INSERT INTO LOYALITY_TRANSACTION (user_id, transaction_id, transaction_name, point_change, reason)
            VALUES (%s, %s, %s, %s, %s)
            """,
            [user_id, next_id, transaction_name, point_change, reason],
        )
        execute_write(
            "UPDATE CUSTOMER SET loyality_point = COALESCE(loyality_point, 0) + %s WHERE user_id = %s",
            [point_change, user_id],
        )
        CustomerRepository.sync_customer_tier(user_id)
        return point_change

    @staticmethod
    def get_reservation_window_days(user_id):
        profile = CustomerRepository.get_loyalty_profile(user_id)
        tier_name = (profile or {}).get("tier_name") or "Bronze"
        mapping = {
            "Bronze": 7,
            "Silver": 14,
            "Gold": 21,
        }
        return mapping.get(tier_name, 7)

    @staticmethod
    def list_loyalty_transactions(user_id, limit=20):
        sql = """
            SELECT
                transaction_id,
                transaction_name,
                point_change,
                reason
            FROM LOYALITY_TRANSACTION
            WHERE user_id = %s
            ORDER BY transaction_id DESC
            LIMIT %s
        """
        return execute_read(sql, [user_id, limit])

    @staticmethod
    def list_tournaments(user_id=None):
        sql = """
            SELECT
                t.tournament_id,
                t.title,
                t.format,
                t.max_participant,
                t.start_date,
                t.end_date,
                t.entry_fee,
                t.open_to_registration,
                b.name AS branch_name,
                COALESCE(reg.registered_count, 0) AS registered_count,
                GREATEST(t.max_participant - COALESCE(reg.registered_count, 0), 0) AS spots_left
            FROM TOURNAMENT t
            JOIN BRANCH b ON b.branch_id = t.branch_id
            LEFT JOIN (
                SELECT tournament_id, COUNT(*) AS registered_count
                FROM CUSTOMER
                WHERE tournament_id IS NOT NULL
                GROUP BY tournament_id
            ) reg ON reg.tournament_id = t.tournament_id
        """
        params = []
        if user_id:
            sql += """
                LEFT JOIN CUSTOMER current_customer
                  ON current_customer.tournament_id = t.tournament_id
                 AND current_customer.user_id = %s
                ORDER BY
                    CASE WHEN current_customer.user_id IS NULL THEN 1 ELSE 0 END,
                    t.start_date,
                    t.title
            """
            params.append(user_id)
        else:
            sql += " ORDER BY t.start_date, t.title"

        rows = execute_read(sql, params)
        joined_id = None
        if user_id:
            joined_rows = execute_read("SELECT tournament_id FROM CUSTOMER WHERE user_id = %s", [user_id])
            joined_id = joined_rows[0]["tournament_id"] if joined_rows else None
            profile = CustomerRepository.get_loyalty_profile(user_id)
            discount_rate = float((profile or {}).get("discount_rate") or 0)
        else:
            discount_rate = 0

        for row in rows:
            row["is_joined"] = row["tournament_id"] == joined_id
            row["discounted_entry_fee"] = float(row["entry_fee"] or 0) * (1 - discount_rate / 100)
        return rows

    @staticmethod
    def join_tournament(user_id, tournament_id):
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    SELECT tournament_id
                    FROM CUSTOMER
                    WHERE user_id = %s
                    FOR UPDATE
                    """,
                    [user_id],
                )
                customer = cursor.fetchone()
                if not customer:
                    raise ValueError("Customer not found")

                current_tournament_id = customer[0]
                if current_tournament_id == tournament_id:
                    raise ValueError("Customer already joined this tournament")
                if current_tournament_id is not None:
                    raise ValueError("Customer is already registered for another tournament")

                cursor.execute(
                    """
                    SELECT max_participant, open_to_registration
                    FROM TOURNAMENT
                    WHERE tournament_id = %s
                    FOR UPDATE
                    """,
                    [tournament_id],
                )
                tournament = cursor.fetchone()
                if not tournament:
                    raise ValueError("Tournament not found")

                max_participant, open_to_registration = tournament
                if not open_to_registration:
                    raise ValueError("Tournament registration is closed")

                cursor.execute(
                    "SELECT COUNT(*) FROM CUSTOMER WHERE tournament_id = %s",
                    [tournament_id],
                )
                registered_count = cursor.fetchone()[0]
                if registered_count >= max_participant:
                    raise ValueError("Tournament is already full")

                cursor.execute(
                    "UPDATE CUSTOMER SET tournament_id = %s WHERE user_id = %s",
                    [tournament_id, user_id],
                )
                CustomerRepository.add_loyalty_points(
                    user_id,
                    CustomerRepository.TOURNAMENT_JOIN_POINTS,
                    "Tournament Registration",
                    f"Joined tournament #{tournament_id}",
                )
                return cursor.rowcount

    @staticmethod
    def leave_tournament(user_id, tournament_id):
        sql = """
            UPDATE CUSTOMER
            SET tournament_id = NULL
            WHERE user_id = %s AND tournament_id = %s
        """
        return execute_write(sql, [user_id, tournament_id])

    @staticmethod
    def list_customers():
        sql = """
            SELECT
                s.user_id,
                s.full_name,
                s.email,
                s.phone,
                c.loyality_point,
                lt.tier_name,
                COALESCE(res.total_reservations, 0) AS total_reservations,
                COALESCE(spend.total_spent, 0) AS total_spent,
                COALESCE(latest_bill.latest_bill_total, 0) AS latest_bill_total,
                res.last_visit,
                active.session_id AS current_session_id,
                active.table_id AS current_table_id,
                active.date AS current_reservation_date,
                active.start_hour AS current_start_hour,
                active.end_hour AS current_end_hour,
                CASE
                    WHEN active.session_id IS NOT NULL THEN 'checked-in'
                    WHEN COALESCE(res.total_reservations, 0) > 0 THEN 'active'
                    ELSE 'inactive'
                END AS status
            FROM CUSTOMER c
            JOIN STAFF s ON s.user_id = c.user_id
            LEFT JOIN LOYALITY_TIER lt ON lt.tier_id = c.tier_id
            LEFT JOIN (
                SELECT
                    t.user_id,
                    COUNT(*) AS total_reservations,
                    MAX(t.date) AS last_visit
                FROM TIME_SLOT t
                GROUP BY t.user_id
            ) res ON res.user_id = c.user_id
            LEFT JOIN (
                SELECT
                    totals.user_id,
                    SUM(totals.amount) AS total_spent
                FROM (
                    SELECT
                        t.user_id,
                        COALESCE(se.table_fee, 0) + COALESCE(se.food_beverage_fee, 0) + COALESCE(se.damage_fee, 0) AS amount
                    FROM TIME_SLOT t
                    LEFT JOIN SESSION_BOOK_SLOT sb
                      ON sb.start_hour = t.start_hour
                     AND sb.end_hour = t.end_hour
                     AND sb.date = t.date
                    LEFT JOIN SESSION se ON se.session_id = sb.session_id

                    UNION ALL

                    SELECT
                        oe.user_id,
                        COALESCE(oe.total_price, 0) AS amount
                    FROM ORDER_ENTITY oe

                    UNION ALL

                    SELECT
                        tr.user_id,
                        COALESCE(tr.paid_fee, 0) AS amount
                    FROM TOURNAMENT_REGISTRATION tr
                    WHERE tr.payment_status = 'completed'
                ) totals
                GROUP BY totals.user_id
            ) spend ON spend.user_id = c.user_id
            LEFT JOIN (
                SELECT
                    latest.user_id,
                    (se.table_fee + se.food_beverage_fee + se.damage_fee) AS latest_bill_total
                FROM (
                    SELECT
                        t.user_id,
                        MAX(CONCAT(t.date, ' ', t.start_hour)) AS latest_reservation_key
                    FROM TIME_SLOT t
                    GROUP BY t.user_id
                ) latest
                JOIN TIME_SLOT t
                  ON t.user_id = latest.user_id
                 AND CONCAT(t.date, ' ', t.start_hour) = latest.latest_reservation_key
                LEFT JOIN SESSION_BOOK_SLOT sb
                  ON sb.start_hour = t.start_hour
                 AND sb.end_hour = t.end_hour
                 AND sb.date = t.date
                LEFT JOIN SESSION se ON se.session_id = sb.session_id
            ) latest_bill ON latest_bill.user_id = c.user_id
            LEFT JOIN (
                SELECT
                    t.user_id,
                    sb.session_id,
                    t.table_id,
                    t.date,
                    t.start_hour,
                    t.end_hour
                FROM TIME_SLOT t
                JOIN SESSION_BOOK_SLOT sb
                  ON sb.start_hour = t.start_hour
                 AND sb.end_hour = t.end_hour
                 AND sb.date = t.date
                JOIN (
                    SELECT user_id, MAX(date) AS max_date
                    FROM TIME_SLOT
                    GROUP BY user_id
                ) latest ON latest.user_id = t.user_id AND latest.max_date = t.date
            ) active ON active.user_id = c.user_id
            ORDER BY s.full_name
        """
        return execute_read(sql)

    @staticmethod
    def clear_customer_balance(user_id):
        execute_write(
            """
            UPDATE SESSION se
            JOIN SESSION_BOOK_SLOT sb ON sb.session_id = se.session_id
            JOIN TIME_SLOT t
              ON t.start_hour = sb.start_hour
             AND t.end_hour = sb.end_hour
             AND t.date = sb.date
            SET se.table_fee = 0,
                se.food_beverage_fee = 0,
                se.damage_fee = 0
            WHERE t.user_id = %s
            """,
            [user_id],
        )
        execute_write("UPDATE ORDER_ENTITY SET total_price = 0 WHERE user_id = %s", [user_id])
        execute_write(
            """
            UPDATE TOURNAMENT_REGISTRATION
            SET paid_fee = 0
            WHERE user_id = %s
            """,
            [user_id],
        )
        return 1

    @staticmethod
    def get_customer_tier_distribution():
        sql = """
            SELECT COALESCE(lt.tier_name, 'Bronze') AS tier_name, COUNT(*) AS customer_count
            FROM CUSTOMER c
            LEFT JOIN LOYALITY_TIER lt ON lt.tier_id = c.tier_id
            GROUP BY COALESCE(lt.tier_name, 'Bronze')
            ORDER BY customer_count DESC, tier_name
        """
        return execute_read(sql)

    @staticmethod
    def get_top_customers(limit=3):
        sql = """
            SELECT s.user_id, s.full_name, c.loyality_point, lt.tier_name
            FROM CUSTOMER c
            JOIN STAFF s ON s.user_id = c.user_id
            LEFT JOIN LOYALITY_TIER lt ON lt.tier_id = c.tier_id
            ORDER BY c.loyality_point DESC, s.full_name
            LIMIT %s
        """
        return execute_read(sql, [limit])
