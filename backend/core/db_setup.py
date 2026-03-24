import os

from django.db import connection
from django.conf import settings


def initialize_database():
    sql_path = os.path.join(settings.BASE_DIR, 'core', 'database', 'tables.sql')

    if not os.path.exists(sql_path):
        print(f"- SQL file not found at {sql_path}")
        return

    try:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT COUNT(*)
                FROM information_schema.tables
                WHERE table_schema = DATABASE()
                  AND table_name = 'SCHEMA_META'
                """
            )
            has_schema_meta = cursor.fetchone()[0] > 0

            if has_schema_meta:
                print("+ Database schema already initialized. Skipping setup script.")
                return

            with open(sql_path, "r") as f:
                sql_script = f.read()
                statements = [s.strip() for s in sql_script.split(";") if s.strip()]

                for statement in statements:
                    cursor.execute(statement)
        print("+ Database tables initialized successfully.")
    except Exception as error:
        print(f"- Initialization Error: {error}")