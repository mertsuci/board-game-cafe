from core.database.db_manager import execute_read


class GameRepository:
    @staticmethod
    def list_games():
        sql = """
            SELECT
                g.game_id,
                g.name,
                g.genre,
                g.player_count_range,
                g.avg_play_time,
                g.description,
                g.complexity_rate,
                COALESCE(AVG(gr.rating), 0) AS avg_rating,
                COALESCE(SUM(CASE WHEN gc.is_available THEN 1 ELSE 0 END), 0) AS available_copies,
                COUNT(gc.copy_id) AS total_copies
            FROM GAME g
            LEFT JOIN GAME_RATING gr ON gr.game_id = g.game_id
            LEFT JOIN GAME_COPY gc ON gc.game_id = g.game_id
            GROUP BY g.game_id, g.name, g.genre, g.player_count_range, g.avg_play_time, g.description, g.complexity_rate
            ORDER BY g.name
        """
        return execute_read(sql)
