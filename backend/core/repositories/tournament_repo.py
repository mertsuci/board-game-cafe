from collections import defaultdict
from datetime import datetime, timedelta
import math
import random

from django.db import connection, transaction

from core.database.db_manager import execute_read, execute_write
from core.repositories.customer_repo import CustomerRepository


class TournamentRepository:
    TOP_FINISHER_POINTS = {
        1: 80,
        2: 45,
        3: 25,
    }

    @staticmethod
    def _table_has_column(table_name, column_name):
        rows = execute_read(
            """
            SELECT COUNT(*) AS column_count
            FROM information_schema.columns
            WHERE table_schema = DATABASE()
              AND table_name = %s
              AND column_name = %s
            """,
            [table_name, column_name],
        )
        return rows[0]["column_count"] > 0

    @staticmethod
    def _next_tournament_id():
        rows = execute_read("SELECT COALESCE(MAX(tournament_id), 0) + 1 AS next_id FROM TOURNAMENT")
        return rows[0]["next_id"] if rows else 1

    @staticmethod
    def _next_match_id():
        rows = execute_read("SELECT COALESCE(MAX(match_id), 0) + 1 AS next_id FROM TOURNAMENT_MATCH")
        return rows[0]["next_id"] if rows else 1

    @staticmethod
    def _tier_name_to_id(tier_name):
        if not tier_name:
            return None
        rows = execute_read(
            "SELECT tier_id FROM LOYALITY_TIER WHERE tier_name = %s LIMIT 1",
            [tier_name],
        )
        return rows[0]["tier_id"] if rows else None

    @staticmethod
    def _tier_rank(tier_id):
        if tier_id is None:
            return 0
        rows = execute_read(
            """
            SELECT COUNT(*) AS tier_rank
            FROM LOYALITY_TIER
            WHERE min_points <= (
                SELECT min_points FROM LOYALITY_TIER WHERE tier_id = %s
            )
            """,
            [tier_id],
        )
        return rows[0]["tier_rank"] if rows else 0

    @staticmethod
    def _customer_tier_rank(user_id):
        rows = execute_read(
            """
            SELECT COALESCE(lt.min_points, 0) AS min_points
            FROM CUSTOMER c
            LEFT JOIN LOYALITY_TIER lt ON lt.tier_id = c.tier_id
            WHERE c.user_id = %s
            """,
            [user_id],
        )
        return rows[0]["min_points"] if rows else 0

    @staticmethod
    def list_tournaments(user_id=None, filters=None, admin=False):
        filters = filters or {}
        current_customer_join = "LEFT JOIN TOURNAMENT_REGISTRATION my_reg ON 1 = 0"
        if user_id:
            current_customer_join = """
                LEFT JOIN TOURNAMENT_REGISTRATION my_reg
                  ON my_reg.tournament_id = t.tournament_id
                 AND my_reg.user_id = %s
            """

        sql = f"""
            SELECT
                t.tournament_id,
                t.title,
                t.game_id,
                g.name AS game_name,
                t.format,
                t.max_participant,
                t.start_date,
                t.end_date,
                t.start_time,
                t.end_time,
                t.entry_fee,
                t.open_to_registration,
                t.status,
                t.branch_id,
                b.name AS branch_name,
                t.prize_summary,
                t.required_tier_id,
                lt.tier_name AS required_tier_name,
                COALESCE(reg.registered_count, 0) AS registered_count,
                GREATEST(t.max_participant - COALESCE(reg.registered_count, 0), 0) AS spots_left,
                COALESCE(my_reg.payment_status, 'not-registered') AS payment_status,
                COALESCE(my_reg.registration_status, 'not-registered') AS registration_status,
                CASE WHEN my_reg.registration_status = 'registered' THEN TRUE ELSE FALSE END AS is_joined,
                ts.rank_position,
                ts.prize_awarded
            FROM TOURNAMENT t
            LEFT JOIN GAME g ON g.game_id = t.game_id
            JOIN BRANCH b ON b.branch_id = t.branch_id
            LEFT JOIN LOYALITY_TIER lt ON lt.tier_id = t.required_tier_id
            LEFT JOIN (
                SELECT tournament_id, COUNT(*) AS registered_count
                FROM TOURNAMENT_REGISTRATION
                WHERE registration_status = 'registered'
                GROUP BY tournament_id
            ) reg ON reg.tournament_id = t.tournament_id
            {current_customer_join}
            LEFT JOIN TOURNAMENT_STANDING ts
              ON ts.tournament_id = t.tournament_id
             AND ts.user_id = my_reg.user_id
            WHERE 1 = 1
        """
        params = []
        if user_id:
            params.append(user_id)

        if not admin:
            sql += " AND t.status IN ('open', 'registration_closed', 'in_progress', 'completed')"

        if filters.get("game_id"):
            sql += " AND t.game_id = %s"
            params.append(filters["game_id"])
        if filters.get("format"):
            sql += " AND t.format = %s"
            params.append(filters["format"])
        if filters.get("branch_id"):
            sql += " AND t.branch_id = %s"
            params.append(filters["branch_id"])
        if filters.get("date_from"):
            sql += " AND t.start_date >= %s"
            params.append(filters["date_from"])
        if filters.get("date_to"):
            sql += " AND t.start_date <= %s"
            params.append(filters["date_to"])
        if filters.get("entry_fee_min"):
            sql += " AND t.entry_fee >= %s"
            params.append(filters["entry_fee_min"])
        if filters.get("entry_fee_max"):
            sql += " AND t.entry_fee <= %s"
            params.append(filters["entry_fee_max"])
        if filters.get("only_open_slots"):
            sql += " AND COALESCE(reg.registered_count, 0) < t.max_participant"
        if filters.get("search"):
            sql += " AND (t.title LIKE %s OR g.name LIKE %s)"
            like_value = f"%{filters['search']}%"
            params.extend([like_value, like_value])

        sql += " ORDER BY FIELD(t.status, 'open', 'registration_closed', 'in_progress', 'completed', 'archived'), t.start_date, t.start_time, t.title"
        rows = execute_read(sql, params)

        customer_profile = CustomerRepository.get_loyalty_profile(user_id) if user_id else None
        customer_discount = float((customer_profile or {}).get("discount_rate") or 0)
        customer_tier_points = int((customer_profile or {}).get("loyality_point") or 0)

        for row in rows:
            row["discounted_entry_fee"] = float(row["entry_fee"] or 0) * (1 - customer_discount / 100)
            row["can_register"] = (
                row["status"] == "open"
                and bool(row["open_to_registration"])
                and int(row["spots_left"] or 0) > 0
                and row.get("registration_status") == "not-registered"
                and (
                    row["required_tier_id"] is None
                    or customer_tier_points >= TournamentRepository._required_tier_min_points(row["required_tier_id"])
                )
            ) if user_id else False
        return rows

    @staticmethod
    def _required_tier_min_points(required_tier_id):
        rows = execute_read(
            "SELECT COALESCE(min_points, 0) AS min_points FROM LOYALITY_TIER WHERE tier_id = %s",
            [required_tier_id],
        )
        return rows[0]["min_points"] if rows else 0

    @staticmethod
    def list_tournament_matches(tournament_id):
        sql = """
            SELECT
                tm.tournament_id,
                tm.match_id,
                tm.round_number,
                tm.status,
                tm.table_id,
                tm.branch_id,
                tm.scheduled_date,
                tm.start_time,
                tm.end_time,
                tm.user_id AS participant_one_id,
                tm.player_two_id,
                tm.winner_user_id,
                tm.score,
                tm.next_match_id,
                tm.seed_order,
                tm.is_bye,
                p1.full_name AS participant_one_name,
                p2.full_name AS participant_two_name,
                winner.full_name AS winner_name
            FROM TOURNAMENT_MATCH tm
            LEFT JOIN STAFF p1 ON p1.user_id = tm.user_id
            LEFT JOIN STAFF p2 ON p2.user_id = tm.player_two_id
            LEFT JOIN STAFF winner ON winner.user_id = tm.winner_user_id
            WHERE tm.tournament_id = %s
            ORDER BY tm.round_number, tm.match_id
        """
        return execute_read(sql, [tournament_id])

    @staticmethod
    def list_tournament_standings(tournament_id):
        sql = """
            SELECT
                ts.tournament_id,
                ts.user_id,
                s.full_name,
                ts.wins,
                ts.losses,
                ts.points,
                ts.rank_position,
                ts.prize_awarded
            FROM TOURNAMENT_STANDING ts
            JOIN STAFF s ON s.user_id = ts.user_id
            WHERE ts.tournament_id = %s
            ORDER BY COALESCE(ts.rank_position, 9999), ts.points DESC, ts.wins DESC, s.full_name
        """
        return execute_read(sql, [tournament_id])

    @staticmethod
    def create_tournament(owner_user_id, data):
        required_fields = [
            "title",
            "game_id",
            "format",
            "max_participant",
            "entry_fee",
            "start_date",
            "end_date",
            "start_time",
            "end_time",
            "branch_id",
        ]
        for field in required_fields:
            if not data.get(field):
                raise ValueError(f"{field} is required")

        if data["format"] not in ["single_elimination", "round_robin"]:
            raise ValueError("format must be single_elimination or round_robin")
        if data["end_date"] <= data["start_date"]:
            raise ValueError("end_date must be later than start_date")

        tournament_id = TournamentRepository._next_tournament_id()
        required_tier_id = data.get("required_tier_id") or TournamentRepository._tier_name_to_id(data.get("required_tier_name"))
        execute_write(
            """
            INSERT INTO TOURNAMENT (
                tournament_id,
                title,
                format,
                max_participant,
                start_date,
                end_date,
                start_time,
                end_time,
                entry_fee,
                open_to_registration,
                branch_id,
                game_id,
                prize_summary,
                required_tier_id,
                status,
                created_by
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE, %s, %s, %s, %s, 'open', %s)
            """,
            [
                tournament_id,
                data["title"],
                data["format"],
                data["max_participant"],
                data["start_date"],
                data["end_date"],
                data["start_time"],
                data["end_time"],
                data["entry_fee"],
                data["branch_id"],
                data["game_id"],
                data.get("prize_summary"),
                required_tier_id,
                owner_user_id,
            ],
        )
        return tournament_id

    @staticmethod
    def register_customer(user_id, tournament_id, payment_recorded=False):
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute("SELECT user_id FROM OWNER WHERE user_id = %s", [user_id])
                customer_exists = execute_read("SELECT user_id FROM CUSTOMER WHERE user_id = %s", [user_id])
                if not customer_exists:
                    raise ValueError("Customer not found")

                cursor.execute(
                    """
                    SELECT
                        t.tournament_id,
                        t.max_participant,
                        t.open_to_registration,
                        t.status,
                        t.start_date,
                        t.end_date,
                        t.start_time,
                        t.end_time,
                        t.entry_fee,
                        t.required_tier_id
                    FROM TOURNAMENT t
                    WHERE t.tournament_id = %s
                    FOR UPDATE
                    """,
                    [tournament_id],
                )
                tournament = cursor.fetchone()
                if not tournament:
                    raise ValueError("Tournament not found")

                (
                    _,
                    max_participant,
                    open_to_registration,
                    status,
                    start_date,
                    end_date,
                    start_time,
                    end_time,
                    entry_fee,
                    required_tier_id,
                ) = tournament

                if status != "open" or not open_to_registration:
                    raise ValueError("Tournament is not open for registration")

                cursor.execute(
                    """
                    SELECT COUNT(*)
                    FROM TOURNAMENT_REGISTRATION
                    WHERE tournament_id = %s
                      AND registration_status = 'registered'
                    """,
                    [tournament_id],
                )
                if cursor.fetchone()[0] >= max_participant:
                    raise ValueError("Tournament is already full")

                cursor.execute(
                    """
                    SELECT registration_status
                    FROM TOURNAMENT_REGISTRATION
                    WHERE tournament_id = %s
                      AND user_id = %s
                    LIMIT 1
                    """,
                    [tournament_id, user_id],
                )
                existing_registration = cursor.fetchone()
                if existing_registration and existing_registration[0] == "registered":
                    raise ValueError("Customer is already registered for this tournament")
                if existing_registration and existing_registration[0] == "cancelled":
                    raise ValueError("You already left this tournament and cannot register again")

                if required_tier_id:
                    user_points = TournamentRepository._customer_tier_rank(user_id)
                    required_points = TournamentRepository._required_tier_min_points(required_tier_id)
                    if user_points < required_points:
                        raise ValueError("Your loyalty tier does not meet this tournament's requirement")

                cursor.execute(
                    """
                    SELECT COUNT(*)
                    FROM TOURNAMENT_REGISTRATION tr
                    JOIN TOURNAMENT other_t ON other_t.tournament_id = tr.tournament_id
                    WHERE tr.user_id = %s
                      AND tr.registration_status = 'registered'
                      AND other_t.status IN ('open', 'registration_closed', 'in_progress')
                      AND other_t.tournament_id <> %s
                      AND other_t.start_date <= %s
                      AND other_t.end_date >= %s
                      AND NOT (other_t.end_time <= %s OR other_t.start_time >= %s)
                    """,
                    [user_id, tournament_id, end_date, start_date, start_time, end_time],
                )
                if cursor.fetchone()[0] > 0:
                    raise ValueError("Customer is already registered for another overlapping tournament")

                if not payment_recorded and float(entry_fee or 0) > 0:
                    raise ValueError("Tournament entry fee payment must be recorded before registration")

                cursor.execute(
                    "SELECT COALESCE(MAX(registration_id), 0) + 1 FROM TOURNAMENT_REGISTRATION"
                )
                registration_id = cursor.fetchone()[0]

                cursor.execute(
                    """
                    INSERT INTO TOURNAMENT_REGISTRATION (
                        registration_id,
                        tournament_id,
                        user_id,
                        payment_status,
                        paid_fee,
                        registration_status
                    )
                    VALUES (%s, %s, %s, %s, %s, 'registered')
                    """,
                    [
                        registration_id,
                        tournament_id,
                        user_id,
                        "completed" if payment_recorded else "pending",
                        entry_fee,
                    ],
                )
                return registration_id

    @staticmethod
    def leave_tournament(user_id, tournament_id):
        affected = execute_write(
            """
            UPDATE TOURNAMENT_REGISTRATION
            SET registration_status = 'cancelled'
            WHERE tournament_id = %s
              AND user_id = %s
              AND registration_status = 'registered'
            """,
            [tournament_id, user_id],
        )
        if affected == 0:
            raise ValueError("Tournament registration not found")
        return affected

    @staticmethod
    def close_registration_and_generate(tournament_id, seeding_mode="random"):
        with transaction.atomic():
            tournament_rows = execute_read(
                """
                SELECT tournament_id, format, branch_id, start_date, end_date, start_time, end_time, status
                FROM TOURNAMENT
                WHERE tournament_id = %s
                FOR UPDATE
                """,
                [tournament_id],
            )
            if not tournament_rows:
                raise ValueError("Tournament not found")

            tournament = tournament_rows[0]
            if tournament["status"] not in ["open", "registration_closed"]:
                raise ValueError("Tournament cannot generate brackets in its current status")

            participants = execute_read(
                """
                SELECT
                    tr.user_id,
                    s.full_name,
                    c.loyality_point
                FROM TOURNAMENT_REGISTRATION tr
                JOIN STAFF s ON s.user_id = tr.user_id
                LEFT JOIN CUSTOMER c ON c.user_id = tr.user_id
                WHERE tr.tournament_id = %s
                  AND tr.registration_status = 'registered'
                ORDER BY c.loyality_point DESC, s.full_name
                """,
                [tournament_id],
            )
            if len(participants) < 2:
                raise ValueError("At least 2 participants are required to generate a tournament bracket")

            execute_write("DELETE FROM TOURNAMENT_MATCH WHERE tournament_id = %s", [tournament_id])
            execute_write("DELETE FROM TOURNAMENT_STANDING WHERE tournament_id = %s", [tournament_id])

            for participant in participants:
                execute_write(
                    """
                    INSERT INTO TOURNAMENT_STANDING (tournament_id, user_id, wins, losses, points, rank_position, prize_awarded)
                    VALUES (%s, %s, 0, 0, 0, NULL, NULL)
                    """,
                    [tournament_id, participant["user_id"]],
                )

            if seeding_mode == "random":
                random.shuffle(participants)

            if tournament["format"] == "single_elimination":
                TournamentRepository._generate_single_elimination_matches(tournament, participants)
            else:
                TournamentRepository._generate_round_robin_matches(tournament, participants)

            execute_write(
                """
                UPDATE TOURNAMENT
                SET open_to_registration = FALSE,
                    status = 'registration_closed'
                WHERE tournament_id = %s
                """,
                [tournament_id],
            )

    @staticmethod
    def _available_tables_for_branch(branch_id):
        return execute_read(
            "SELECT table_id FROM TABLE_ENTITY WHERE branch_id = %s ORDER BY table_id",
            [branch_id],
        )

    @staticmethod
    def _round_times(start_time, end_time, round_index):
        start_dt = datetime.combine(datetime.today(), start_time)
        end_dt = datetime.combine(datetime.today(), end_time)
        duration = max(int((end_dt - start_dt).total_seconds() // 60), 60)
        round_start = start_dt + timedelta(minutes=duration * round_index)
        round_end = round_start + timedelta(minutes=duration)
        return round_start.time(), round_end.time()

    @staticmethod
    def _generate_single_elimination_matches(tournament, participants):
        participant_ids = [item["user_id"] for item in participants]
        bracket_size = 1
        while bracket_size < len(participant_ids):
            bracket_size *= 2
        seeds = participant_ids + [None] * (bracket_size - len(participant_ids))
        table_ids = [row["table_id"] for row in TournamentRepository._available_tables_for_branch(tournament["branch_id"])] or [1]
        next_match_id = TournamentRepository._next_match_id()
        rounds = int(math.log2(bracket_size))
        round_matches = {}

        # create placeholders from final backwards so next links are known
        for round_number in range(rounds, 0, -1):
            match_count = 2 ** (rounds - round_number)
            round_matches[round_number] = []
            round_start, round_end = TournamentRepository._round_times(
                tournament["start_time"], tournament["end_time"], round_number - 1
            )
            scheduled_date = tournament["start_date"] + timedelta(days=round_number - 1)
            for pair_index in range(match_count):
                match_id = next_match_id
                next_match_id += 1
                next_match = None
                if round_number < rounds:
                    next_match = round_matches[round_number + 1][pair_index // 2]["match_id"]
                match_payload = {
                    "match_id": match_id,
                    "round_number": round_number,
                    "next_match_id": next_match,
                    "table_id": table_ids[pair_index % len(table_ids)],
                    "scheduled_date": scheduled_date,
                    "start_time": round_start,
                    "end_time": round_end,
                }
                round_matches[round_number].append(match_payload)

        # insert all rows first without self-referencing links to avoid FK ordering failures
        for round_number in range(1, rounds + 1):
            for idx, match in enumerate(round_matches[round_number]):
                p1 = seeds[idx * 2] if round_number == 1 else None
                p2 = seeds[idx * 2 + 1] if round_number == 1 else None
                is_bye = round_number == 1 and (p1 is None or p2 is None)
                execute_write(
                    """
                    INSERT INTO TOURNAMENT_MATCH (
                        tournament_id,
                        match_id,
                        user_id,
                        player_two_id,
                        status,
                        round_number,
                        is_tie,
                        next_match_id,
                        branch_id,
                        table_id,
                        scheduled_date,
                        start_time,
                        end_time,
                        score,
                        winner_user_id,
                        seed_order,
                        is_bye,
                        source_match_one_id,
                        source_match_two_id
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, FALSE, NULL, %s, %s, %s, %s, %s, NULL, %s, %s, %s, NULL, NULL)
                    """,
                    [
                        tournament["tournament_id"],
                        match["match_id"],
                        p1,
                        p2,
                        "completed" if is_bye else "scheduled",
                        round_number,
                        tournament["branch_id"],
                        match["table_id"],
                        match["scheduled_date"],
                        match["start_time"],
                        match["end_time"],
                        p1 or p2 if is_bye else None,
                        idx + 1,
                        is_bye,
                    ],
                )

        # backfill links and source placeholders once every match row exists
        for round_number in range(1, rounds + 1):
            for idx, match in enumerate(round_matches[round_number]):
                source_one = None
                source_two = None
                if round_number > 1:
                    source_one = round_matches[round_number - 1][idx * 2]["match_id"]
                    source_two = round_matches[round_number - 1][idx * 2 + 1]["match_id"]
                execute_write(
                    """
                    UPDATE TOURNAMENT_MATCH
                    SET next_match_id = %s,
                        source_match_one_id = %s,
                        source_match_two_id = %s
                    WHERE tournament_id = %s
                      AND match_id = %s
                    """,
                    [
                        match["next_match_id"],
                        source_one,
                        source_two,
                        tournament["tournament_id"],
                        match["match_id"],
                    ],
                )

        # auto-advance byes
        for match in round_matches[1]:
            rows = execute_read(
                """
                SELECT user_id, player_two_id, winner_user_id, next_match_id
                FROM TOURNAMENT_MATCH
                WHERE tournament_id = %s AND match_id = %s
                """,
                [tournament["tournament_id"], match["match_id"]],
            )
            if not rows:
                continue
            row = rows[0]
            if row["winner_user_id"] and row["next_match_id"]:
                TournamentRepository._advance_single_elimination_winner(
                    tournament["tournament_id"],
                    match["match_id"],
                    row["next_match_id"],
                    row["winner_user_id"],
                )

    @staticmethod
    def _generate_round_robin_matches(tournament, participants):
        player_ids = [item["user_id"] for item in participants]
        if len(player_ids) % 2 == 1:
            player_ids.append(None)
        n = len(player_ids)
        rounds = []
        arr = player_ids[:]
        for _ in range(n - 1):
            pairings = []
            for i in range(n // 2):
                left = arr[i]
                right = arr[n - 1 - i]
                if left is not None and right is not None:
                    pairings.append((left, right))
            rounds.append(pairings)
            arr = [arr[0]] + [arr[-1]] + arr[1:-1]

        table_ids = [row["table_id"] for row in TournamentRepository._available_tables_for_branch(tournament["branch_id"])] or [1]
        next_match_id = TournamentRepository._next_match_id()
        for round_index, pairings in enumerate(rounds, start=1):
            round_start, round_end = TournamentRepository._round_times(
                tournament["start_time"], tournament["end_time"], round_index - 1
            )
            scheduled_date = tournament["start_date"] + timedelta(days=round_index - 1)
            for pair_index, (p1, p2) in enumerate(pairings):
                execute_write(
                    """
                    INSERT INTO TOURNAMENT_MATCH (
                        tournament_id,
                        match_id,
                        user_id,
                        player_two_id,
                        status,
                        round_number,
                        is_tie,
                        next_match_id,
                        branch_id,
                        table_id,
                        scheduled_date,
                        start_time,
                        end_time,
                        score,
                        winner_user_id,
                        seed_order,
                        is_bye
                    )
                    VALUES (%s, %s, %s, %s, 'scheduled', %s, FALSE, NULL, %s, %s, %s, %s, %s, NULL, NULL, %s, FALSE)
                    """,
                    [
                        tournament["tournament_id"],
                        next_match_id,
                        p1,
                        p2,
                        round_index,
                        tournament["branch_id"],
                        table_ids[pair_index % len(table_ids)],
                        scheduled_date,
                        round_start,
                        round_end,
                        pair_index + 1,
                    ],
                )
                next_match_id += 1

    @staticmethod
    def record_match_result(tournament_id, match_id, winner_user_id, score, status):
        with transaction.atomic():
            matches = execute_read(
                """
                SELECT
                    tournament_id, match_id, user_id, player_two_id, next_match_id, round_number, status
                FROM TOURNAMENT_MATCH
                WHERE tournament_id = %s AND match_id = %s
                FOR UPDATE
                """,
                [tournament_id, match_id],
            )
            if not matches:
                raise ValueError("Match not found")

            match = matches[0]
            if match["status"] == "completed":
                raise ValueError("This match result has already been saved")
            participants = [match["user_id"], match["player_two_id"]]
            if winner_user_id not in participants:
                raise ValueError("Winner must be one of the match participants")

            loser_user_id = participants[0] if participants[1] == winner_user_id else participants[1]
            execute_write(
                """
                UPDATE TOURNAMENT_MATCH
                SET winner_user_id = %s,
                    score = %s,
                    status = %s
                WHERE tournament_id = %s AND match_id = %s
                """,
                [winner_user_id, score, status, tournament_id, match_id],
            )
            execute_write(
                """
                UPDATE TOURNAMENT
                SET status = 'in_progress'
                WHERE tournament_id = %s
                  AND status IN ('registration_closed', 'open')
                """,
                [tournament_id],
            )

            tournament_rows = execute_read(
                "SELECT format FROM TOURNAMENT WHERE tournament_id = %s",
                [tournament_id],
            )
            tournament_format = tournament_rows[0]["format"] if tournament_rows else None

            if tournament_format == "single_elimination":
                if match["next_match_id"]:
                    TournamentRepository._advance_single_elimination_winner(
                        tournament_id,
                        match_id,
                        match["next_match_id"],
                        winner_user_id,
                    )
            else:
                TournamentRepository._add_standing_delta(tournament_id, winner_user_id, wins=1, losses=0, points=3)
                if loser_user_id:
                    TournamentRepository._add_standing_delta(tournament_id, loser_user_id, wins=0, losses=1, points=0)
                TournamentRepository._recalculate_rank_positions(tournament_id)

    @staticmethod
    def _add_standing_delta(tournament_id, user_id, wins=0, losses=0, points=0):
        execute_write(
            """
            INSERT INTO TOURNAMENT_STANDING (tournament_id, user_id, wins, losses, points, rank_position, prize_awarded)
            VALUES (%s, %s, %s, %s, %s, NULL, NULL)
            ON DUPLICATE KEY UPDATE
                wins = wins + VALUES(wins),
                losses = losses + VALUES(losses),
                points = points + VALUES(points)
            """,
            [tournament_id, user_id, wins, losses, points],
        )

    @staticmethod
    def _advance_single_elimination_winner(tournament_id, source_match_id, next_match_id, winner_user_id):
        matches = execute_read(
            """
            SELECT match_id, source_match_one_id, source_match_two_id, user_id, player_two_id
            FROM TOURNAMENT_MATCH
            WHERE tournament_id = %s AND match_id = %s
            """,
            [tournament_id, next_match_id],
        )
        if not matches:
            return
        target = matches[0]
        update_fields = {}
        if target.get("source_match_one_id") == source_match_id:
            update_fields["user_id"] = winner_user_id
        elif target.get("source_match_two_id") == source_match_id:
            update_fields["player_two_id"] = winner_user_id
        elif target.get("user_id") is None:
            update_fields["user_id"] = winner_user_id
        else:
            update_fields["player_two_id"] = winner_user_id

        updates = []
        params = []
        for key, value in update_fields.items():
            updates.append(f"{key} = %s")
            params.append(value)
        if updates:
            params.extend([tournament_id, next_match_id])
            execute_write(
                f"UPDATE TOURNAMENT_MATCH SET {', '.join(updates)} WHERE tournament_id = %s AND match_id = %s",
                params,
            )
        # Do not auto-complete downstream rounds just because one side is still TBD.
        # Only first-round structural byes are auto-completed during bracket generation.

    @staticmethod
    def _recalculate_rank_positions(tournament_id):
        standings = execute_read(
            """
            SELECT user_id, points, wins, losses
            FROM TOURNAMENT_STANDING
            WHERE tournament_id = %s
            ORDER BY points DESC, wins DESC, losses ASC, user_id
            """,
            [tournament_id],
        )
        for index, standing in enumerate(standings, start=1):
            execute_write(
                """
                UPDATE TOURNAMENT_STANDING
                SET rank_position = %s
                WHERE tournament_id = %s AND user_id = %s
                """,
                [index, tournament_id, standing["user_id"]],
            )

    @staticmethod
    def complete_tournament(tournament_id):
        incomplete = execute_read(
            """
            SELECT COUNT(*) AS incomplete_count
            FROM TOURNAMENT_MATCH
            WHERE tournament_id = %s
              AND status <> 'completed'
            """,
            [tournament_id],
        )
        if incomplete and incomplete[0]["incomplete_count"] > 0:
            raise ValueError("All matches must be completed before finishing the tournament")

        tournament_rows = execute_read(
            "SELECT prize_summary, format FROM TOURNAMENT WHERE tournament_id = %s",
            [tournament_id],
        )
        prize_summary = (tournament_rows[0]["prize_summary"] if tournament_rows else None) or "Trophy / Cafe Credit"
        tournament_format = tournament_rows[0]["format"] if tournament_rows else None

        if tournament_format == "single_elimination":
            final_rows = execute_read(
                """
                SELECT match_id, user_id, player_two_id, winner_user_id
                FROM TOURNAMENT_MATCH
                WHERE tournament_id = %s
                ORDER BY round_number DESC, match_id DESC
                LIMIT 1
                """,
                [tournament_id],
            )
            if not final_rows or not final_rows[0]["winner_user_id"]:
                raise ValueError("Final match winner is required before completing the tournament")

            champion_id = final_rows[0]["winner_user_id"]
            execute_write(
                """
                UPDATE TOURNAMENT_STANDING
                SET rank_position = CASE WHEN user_id = %s THEN 1 ELSE NULL END,
                    prize_awarded = CASE WHEN user_id = %s THEN %s ELSE NULL END
                WHERE tournament_id = %s
                """,
                [champion_id, champion_id, f"Champion - {prize_summary}", tournament_id],
            )
            CustomerRepository.add_loyalty_points(
                champion_id,
                TournamentRepository.TOP_FINISHER_POINTS.get(1, 80),
                "Tournament Champion",
                f"Won single-elimination tournament #{tournament_id}",
            )
        else:
            TournamentRepository._recalculate_rank_positions(tournament_id)
            standings = TournamentRepository.list_tournament_standings(tournament_id)
            for standing in standings[:3]:
                prize_label = f"{standing['rank_position']}. place - {prize_summary}"
                execute_write(
                    """
                    UPDATE TOURNAMENT_STANDING
                    SET prize_awarded = %s
                    WHERE tournament_id = %s AND user_id = %s
                    """,
                    [prize_label, tournament_id, standing["user_id"]],
                )
                CustomerRepository.add_loyalty_points(
                    standing["user_id"],
                    TournamentRepository.TOP_FINISHER_POINTS.get(standing["rank_position"], 10),
                    "Tournament Placement",
                    f"Finished tournament #{tournament_id} in place {standing['rank_position']}",
                )

        execute_write(
            """
            UPDATE TOURNAMENT
            SET status = 'completed',
                open_to_registration = FALSE
            WHERE tournament_id = %s
            """,
            [tournament_id],
        )

    @staticmethod
    def archive_tournament(tournament_id):
        return execute_write(
            "UPDATE TOURNAMENT SET status = 'archived' WHERE tournament_id = %s",
            [tournament_id],
        )

    @staticmethod
    def get_reports():
        return {
            "popular_games": execute_read(
                """
                SELECT COALESCE(g.name, t.title) AS game_name, COUNT(*) AS tournament_count
                FROM TOURNAMENT t
                LEFT JOIN GAME g ON g.game_id = t.game_id
                GROUP BY COALESCE(g.name, t.title)
                ORDER BY tournament_count DESC, game_name
                LIMIT 5
                """
            ),
            "average_participation": execute_read(
                """
                SELECT ROUND(AVG(reg_counts.registered_count), 2) AS average_participation
                FROM (
                    SELECT t.tournament_id, COUNT(tr.user_id) AS registered_count
                    FROM TOURNAMENT t
                    LEFT JOIN TOURNAMENT_REGISTRATION tr
                      ON tr.tournament_id = t.tournament_id
                     AND tr.registration_status = 'registered'
                    GROUP BY t.tournament_id
                ) reg_counts
                """
            ),
            "revenue": execute_read(
                """
                SELECT
                    ROUND(COALESCE(SUM(paid_fee), 0), 2) AS total_revenue
                FROM TOURNAMENT_REGISTRATION
                WHERE payment_status = 'completed'
                  AND registration_status = 'registered'
                """
            ),
            "top_players": execute_read(
                """
                SELECT
                    ts.user_id,
                    s.full_name,
                    SUM(ts.points) AS total_points,
                    SUM(ts.wins) AS total_wins
                FROM TOURNAMENT_STANDING ts
                JOIN STAFF s ON s.user_id = ts.user_id
                GROUP BY ts.user_id, s.full_name
                ORDER BY total_points DESC, total_wins DESC, s.full_name
                LIMIT 10
                """
            ),
            "points_distribution": CustomerRepository.get_customer_tier_distribution(),
            "redemption_rates": execute_read(
                """
                SELECT
                    COUNT(CASE WHEN point_change < 0 THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0) AS redemption_rate
                FROM LOYALITY_TRANSACTION
                """
            ),
            "revenue_impact": execute_read(
                """
                SELECT
                    ROUND(COALESCE(SUM(t.entry_fee - tr.paid_fee), 0), 2) AS total_discount_given
                FROM TOURNAMENT_REGISTRATION tr
                JOIN TOURNAMENT t ON t.tournament_id = tr.tournament_id
                WHERE tr.payment_status = 'completed' AND tr.paid_fee < t.entry_fee
                """
            ),
            "most_loyal_customers": CustomerRepository.get_top_customers(limit=10),
        }
