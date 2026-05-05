from datetime import date, time
from unittest import TestCase
from unittest.mock import patch

from core.repositories.tournament_repo import TournamentRepository


class TournamentRepositoryTests(TestCase):
    @patch("core.repositories.tournament_repo.execute_write")
    @patch.object(TournamentRepository, "_available_tables_for_branch", return_value=[{"table_id": 1}, {"table_id": 2}])
    @patch.object(TournamentRepository, "_next_match_id", return_value=10)
    def test_round_robin_generation_creates_expected_match_count(self, _next_match_id, _tables, mock_write):
        tournament = {
            "tournament_id": 7,
            "branch_id": 1,
            "start_date": date(2026, 5, 20),
            "start_time": time(18, 0),
            "end_time": time(20, 0),
        }
        participants = [{"user_id": 1}, {"user_id": 2}, {"user_id": 3}, {"user_id": 4}]

        TournamentRepository._generate_round_robin_matches(tournament, participants)

        insert_calls = [call for call in mock_write.call_args_list if "INSERT INTO TOURNAMENT_MATCH" in call.args[0]]
        self.assertEqual(len(insert_calls), 6)

    @patch("core.repositories.tournament_repo.execute_write")
    @patch("core.repositories.tournament_repo.execute_read")
    @patch.object(TournamentRepository, "_available_tables_for_branch", return_value=[{"table_id": 1}])
    @patch.object(TournamentRepository, "_next_match_id", return_value=20)
    def test_single_elimination_generation_creates_bye_capable_bracket(self, _next_match_id, _tables, mock_read, mock_write):
        mock_read.side_effect = [
            [],
            [
                {"round_number": 1, "match_id": 20},
                {"round_number": 1, "match_id": 21},
                {"round_number": 2, "match_id": 22},
            ],
        ]
        tournament = {
            "tournament_id": 9,
            "branch_id": 1,
            "start_date": date(2026, 5, 20),
            "start_time": time(18, 0),
            "end_time": time(20, 0),
        }
        participants = [{"user_id": 1}, {"user_id": 2}, {"user_id": 3}]

        TournamentRepository._generate_single_elimination_matches(tournament, participants)

        insert_calls = [call for call in mock_write.call_args_list if "INSERT INTO TOURNAMENT_MATCH" in call.args[0]]
        self.assertEqual(len(insert_calls), 3)

    @patch("core.repositories.tournament_repo.execute_read")
    def test_required_tier_min_points_uses_query_result(self, mock_read):
        mock_read.return_value = [{"min_points": 250}]
        self.assertEqual(TournamentRepository._required_tier_min_points(2), 250)

    @patch("core.repositories.tournament_repo.execute_read")
    def test_reports_shape_contains_required_sections(self, mock_read):
        mock_read.side_effect = [
            [{"game_name": "Catan", "tournament_count": 3}],
            [{"average_participation": 6.5}],
            [{"total_revenue": 450.0}],
            [{"user_id": 2, "full_name": "Test User", "total_points": 8, "total_wins": 3}],
        ]
        reports = TournamentRepository.get_reports()
        self.assertIn("popular_games", reports)
        self.assertIn("average_participation", reports)
        self.assertIn("revenue", reports)
        self.assertIn("top_players", reports)
