from django.db import connection

def execute_read(query, params=None):
    """For SELECT queries."""
    with connection.cursor() as cursor:
        cursor.execute(query, params)
        # Convert tuples to a list of dictionaries for easy use in React
        columns = [col[0] for col in cursor.description]
        return [dict(zip(columns, row)) for row in cursor.fetchall()]

def execute_write(query, params=None):
    """For INSERT, UPDATE, DELETE."""
    with connection.cursor() as cursor:
        cursor.execute(query, params)
        return cursor.rowcount # Tells you how many rows were affected