from core.database.db_manager import execute_read, execute_write


class GameRepository:
    @staticmethod
    def list_games(
        search=None,
        genre=None,
        player_count_range=None,
        difficulty_min=None,
        difficulty_max=None,
        play_time_min=None,
        play_time_max=None,
        availability=None,
        branch_id=None,
    ):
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
            WHERE 1 = 1
        """
        params = []

        if branch_id:
            sql += " AND gc.branch_id = %s"
            params.append(branch_id)

        if search:
            sql += " AND g.name LIKE %s"
            params.append(f"%{search}%")

        if genre:
            sql += " AND g.genre = %s"
            params.append(genre)

        if player_count_range:
            sql += " AND g.player_count_range = %s"
            params.append(player_count_range)

        if difficulty_min is not None:
            sql += " AND g.complexity_rate >= %s"
            params.append(difficulty_min)

        if difficulty_max is not None:
            sql += " AND g.complexity_rate <= %s"
            params.append(difficulty_max)

        if play_time_min is not None:
            sql += " AND g.avg_play_time >= %s"
            params.append(play_time_min)

        if play_time_max is not None:
            sql += " AND g.avg_play_time <= %s"
            params.append(play_time_max)

        sql += """
            GROUP BY g.game_id, g.name, g.genre, g.player_count_range, g.avg_play_time, g.description, g.complexity_rate
        """

        if availability == "available":
            sql += " HAVING available_copies > 0"
        elif availability == "unavailable":
            sql += " HAVING available_copies = 0"

        sql += " ORDER BY g.name"
        return execute_read(sql, params)

    @staticmethod
    def suggest_similar_games(game_id, branch_id):
        sql = """
            SELECT
                g2.game_id,
                g2.name,
                g2.genre,
                g2.player_count_range,
                g2.avg_play_time,
                COALESCE(SUM(CASE WHEN gc.is_available THEN 1 ELSE 0 END), 0) AS available_copies,
                COALESCE(AVG(gr.rating), 0) AS avg_rating
            FROM GAME g1
            JOIN GAME g2
              ON g2.genre = g1.genre
             AND g2.game_id <> g1.game_id
            LEFT JOIN GAME_COPY gc
              ON gc.game_id = g2.game_id
             AND gc.branch_id = %s
            LEFT JOIN GAME_RATING gr ON gr.game_id = g2.game_id
            WHERE g1.game_id = %s
            GROUP BY g2.game_id, g2.name, g2.genre, g2.player_count_range, g2.avg_play_time
            HAVING available_copies > 0
            ORDER BY avg_rating DESC, available_copies DESC, g2.name
            LIMIT 5
        """
        return execute_read(sql, [branch_id, game_id])

    @staticmethod
    def upsert_rating(game_id, user_id, rating, comment=None):
        sql = """
            INSERT INTO GAME_RATING (game_id, user_id, rating, comment)
            VALUES (%s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment)
        """
        return execute_write(sql, [game_id, user_id, rating, comment])

    @staticmethod
    def list_game_ratings(game_id):
        return execute_read(
            """
            SELECT
                gr.user_id,
                s.full_name,
                gr.rating,
                gr.comment,
                gr.rated_at
            FROM GAME_RATING gr
            JOIN STAFF s ON s.user_id = gr.user_id
            WHERE gr.game_id = %s
            ORDER BY gr.rating DESC, gr.rated_at DESC, s.full_name
            """,
            [game_id],
        )
