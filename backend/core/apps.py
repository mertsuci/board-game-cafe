from django.apps import AppConfig

class CoreConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'core'

    def ready(self):
        # This code runs when Django starts
        from .db_setup import initialize_database
        try:
            initialize_database()
        except Exception as e:
            # We use a try/except because if MySQL is still booting up,
            # we don't want the whole Django app to crash immediately.
            print(f"- Database not ready yet: {e}")