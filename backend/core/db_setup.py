import os
from django.db import connection
from django.conf import settings

def initialize_database():
    # Use absolute path so it works everywhere
    sql_path = os.path.join(settings.BASE_DIR, 'core', 'database', 'tables.sql')
    
    if not os.path.exists(sql_path):
        print(f"- SQL file not found at {sql_path}")
        return

    try:
        with connection.cursor() as cursor:
            with open(sql_path, "r") as f:
                sql_script = f.read()
                # Split by semicolon but ignore empty statements
                statements = [s.strip() for s in sql_script.split(";") if s.strip()]
                
                for statement in statements:
                    cursor.execute(statement)
        print("+ Database tables initialized successfully.")
    except Exception as e:
        print(f"- Initialization Error: {e}")