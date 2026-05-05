import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, MapPin, Users, Trash2, Search } from 'lucide-react';

import { apiRequest, getCurrentUser } from '../../lib/api';
import { pushToast } from '../../lib/toast';

const MyReservations = () => {
  const currentUser = getCurrentUser();
  const [reservations, setReservations] = useState([]);
  const [sessionGames, setSessionGames] = useState({});
  const [ratingDrafts, setRatingDrafts] = useState({});
  const [availableGames, setAvailableGames] = useState({});
  const [gameSearch, setGameSearch] = useState({});
  const [selectedGameId, setSelectedGameId] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState('');

  const loadReservations = async () => {
    if (!currentUser?.id) {
      setMessage('Please log in again to view your reservations.');
      setIsLoading(false);
      return;
    }

    try {
      const data = await apiRequest(`/my-reservations/?customer_id=${currentUser.id}`);
      setReservations(data.reservations || []);
      setMessage('');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReservations();
  }, []);

  const upcomingReservations = useMemo(
    () =>
      reservations.filter((reservation) => {
        const reservationDateTime = new Date(`${reservation.date}T${reservation.start_hour}`);
        return reservationDateTime >= new Date();
      }),
    [reservations],
  );

  const pastReservations = useMemo(
    () =>
      reservations.filter((reservation) => {
        const reservationDateTime = new Date(`${reservation.date}T${reservation.start_hour}`);
        return reservationDateTime < new Date();
      }),
    [reservations],
  );

  const handleDelete = async (sessionId) => {
    if (!currentUser?.id) return;

    try {
      await apiRequest('/reservations/delete/', {
        method: 'DELETE',
        body: JSON.stringify({
          customer_id: currentUser.id,
          session_id: sessionId,
        }),
      });
      await loadReservations();
      pushToast('Reservation cancelled successfully.', 'success');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const loadSessionGames = async (sessionId, preserveScroll = false) => {
    if (!sessionId) return;
    const scrollY = preserveScroll ? window.scrollY : null;
    try {
      const data = await apiRequest(`/session-game-copies/${sessionId}/?user_id=${currentUser.id}`);
      setSessionGames((current) => ({ ...current, [sessionId]: data.game_copies || [] }));
      setRatingDrafts((current) => {
        const next = { ...current };
        (data.game_copies || []).forEach((game) => {
          next[`${sessionId}-${game.game_id}-${game.copy_id}`] = {
            rating: game.user_rating == null ? '' : String(game.user_rating),
            comment: game.user_comment || '',
          };
        });
        return next;
      });
      if (preserveScroll && scrollY !== null) {
        window.requestAnimationFrame(() => window.scrollTo({ top: scrollY }));
      }
    } catch (error) {
      setMessage(error.message);
    }
  };

  const loadAvailableGames = async (sessionId, branchId, search = '') => {
    try {
      const params = new URLSearchParams({ session_id: String(sessionId), branch_id: String(branchId) });
      if (search) params.set('search', search);
      const data = await apiRequest(`/session-games/available/?${params.toString()}`);
      setAvailableGames((current) => ({ ...current, [sessionId]: data.games || [] }));
    } catch (error) {
      setMessage(error.message);
    }
  };

  const addGameToSession = async (reservation) => {
    const gameId = selectedGameId[reservation.session_id];
    if (!gameId) {
      pushToast('Choose a game to reserve for this session.', 'error');
      setMessage('Choose a game to reserve for this session.');
      return;
    }

    try {
      await apiRequest('/session-games/reserve/', {
        method: 'POST',
        body: JSON.stringify({
          session_id: reservation.session_id,
          branch_id: reservation.branch_id,
          game_id: Number(gameId),
        }),
      });
      await loadSessionGames(reservation.session_id, true);
      await loadAvailableGames(reservation.session_id, reservation.branch_id, gameSearch[reservation.session_id] || '');
      pushToast('Current game switched successfully. Previous game moved to session history.', 'success');
      setMessage('Current game switched successfully.');
    } catch (error) {
      setMessage(error.message);
      try {
        const suggestions = await apiRequest(`/games/suggestions/?game_id=${gameId}&branch_id=${reservation.branch_id}`);
        setAvailableGames((current) => ({ ...current, [reservation.session_id]: suggestions.suggestions || [] }));
      } catch {
        // keep original message
      }
    }
  };

  const saveRating = async (sessionId, gameId, copyId) => {
    const draft = ratingDrafts[`${sessionId}-${gameId}-${copyId}`];
    if (!draft || draft.rating === '') {
      pushToast('Select a rating before saving.', 'error');
      setMessage('Select a rating before saving.');
      return;
    }

    try {
      await apiRequest('/games/rating/', {
        method: 'POST',
        body: JSON.stringify({
          game_id: gameId,
          user_id: currentUser.id,
          rating: Number(draft.rating),
          comment: draft.comment,
        }),
      });
      setRatingDrafts((current) => ({
        ...current,
        [`${sessionId}-${gameId}-${copyId}`]: {
          rating: String(draft.rating),
          comment: draft.comment,
        },
      }));
      pushToast('Game rating saved.', 'success');
      setMessage('Game rating saved.');
      setSessionGames((current) => ({
        ...current,
        [sessionId]: (current[sessionId] || []).map((game) =>
          game.game_id === gameId && game.copy_id === copyId
            ? { ...game, user_rating: Number(draft.rating), user_comment: draft.comment }
            : game,
        ),
      }));
    } catch (error) {
      setMessage(error.message);
    }
  };

  const ReservationCard = ({ reservation, allowCancel }) => (
    <div className="glass-panel rounded-3xl p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-white">
            {reservation.branch_name} • Table {reservation.table_id}
          </h3>
          <p className="text-sm text-slate-400 mt-1">Session #{reservation.session_id}</p>
        </div>
        {allowCancel ? (
          <button
            type="button"
            onClick={() => handleDelete(reservation.session_id)}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-500"
          >
            <Trash2 size={16} />
            Cancel
          </button>
        ) : null}
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
        <div className="flex items-center gap-2 text-slate-300">
          <Calendar size={16} className="text-slate-400" />
          {reservation.date}
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <Clock size={16} className="text-slate-400" />
          {reservation.start_hour?.slice(0, 5)} - {reservation.end_hour?.slice(0, 5)}
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <MapPin size={16} className="text-slate-400" />
          Branch #{reservation.branch_id}
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <Users size={16} className="text-slate-400" />
          {reservation.number_of_people} people
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <span>Table Fee:</span>
          <span className="font-medium text-white">{Number(reservation.table_fee || 0).toFixed(2)} TL</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <span>Food Fee:</span>
          <span className="font-medium text-white">{Number(reservation.food_beverage_fee || 0).toFixed(2)} TL</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <span>Auto table fee ({reservation.number_of_people} x 75):</span>
          <span className="font-medium text-white">
            {(Number(reservation.number_of_people || 0) * 75).toFixed(2)} TL
          </span>
        </div>
      </div>

      {reservation.session_id ? (
        <div className="mt-5 border-t border-slate-700 pt-4">
          <div className="flex flex-col gap-3 lg:flex-row">
            <button
              type="button"
              onClick={() => loadSessionGames(reservation.session_id, true)}
              className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-medium text-white hover:bg-slate-600"
            >
              {sessionGames[reservation.session_id] ? 'Refresh Reserved Games' : 'Load Reserved Games'}
            </button>
            {allowCancel ? (
              <>
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 text-slate-400" size={16} />
                  <input
                    type="text"
                    value={gameSearch[reservation.session_id] || ''}
                    onChange={(e) => {
                      const value = e.target.value;
                      setGameSearch((current) => ({ ...current, [reservation.session_id]: value }));
                      loadAvailableGames(reservation.session_id, reservation.branch_id, value);
                    }}
                    onFocus={() => loadAvailableGames(reservation.session_id, reservation.branch_id, gameSearch[reservation.session_id] || '')}
                    placeholder="Search another game by name..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 pl-10 pr-4 py-2 text-white"
                  />
                </div>
                <select
                  value={selectedGameId[reservation.session_id] || ''}
                  onChange={(e) => setSelectedGameId((current) => ({ ...current, [reservation.session_id]: e.target.value }))}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                >
                  <option value="">Select game</option>
                  {(availableGames[reservation.session_id] || []).map((game) => (
                    <option key={game.game_id} value={game.game_id}>
                      {game.name} • {game.genre || 'General'}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => addGameToSession(reservation)}
                  className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
                >
                  Reserve Game
                </button>
              </>
            ) : null}
          </div>

          {sessionGames[reservation.session_id]?.length ? (
            <div className="mt-4 space-y-3">
              {sessionGames[reservation.session_id].map((game) => {
                const draftKey = `${reservation.session_id}-${game.game_id}-${game.copy_id}`;
                const draft = ratingDrafts[draftKey] || { rating: '', comment: '' };
                return (
                  <div key={`${reservation.session_id}-${game.game_id}-${game.copy_id}`} className="rounded-2xl bg-slate-800 p-4">
                    <p className="font-medium text-white">
                      {game.game_name} • Copy #{game.copy_id}
                    </p>
                    <p className="mt-2 inline-flex rounded-full border border-slate-600 px-2 py-1 text-xs font-medium text-slate-300">
                      {game.is_current ? 'Current game' : 'Past game'}
                    </p>
                    <p className="text-sm text-slate-400 mt-1">Condition: {game.condition || 'Unknown'}</p>
                    {!allowCancel ? (
                      <div className="mt-4 grid grid-cols-1 md:grid-cols-[140px_1fr_auto] gap-3">
                        <select
                          value={draft.rating === '' ? '' : String(draft.rating)}
                          onChange={(e) => setRatingDrafts((current) => ({
                            ...current,
                            [draftKey]: {
                              ...draft,
                              rating: e.target.value,
                            },
                          }))}
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                        >
                          <option value="">Select rating</option>
                          {[1, 2, 3, 4, 5].map((rating) => (
                            <option key={rating} value={rating}>{rating} / 5</option>
                          ))}
                        </select>
                        <textarea
                          rows="2"
                          value={draft.comment}
                          onChange={(e) => setRatingDrafts((current) => ({
                            ...current,
                            [draftKey]: {
                              ...draft,
                              comment: e.target.value,
                            },
                          }))}
                          placeholder="Comment on this game..."
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                        />
                        <button
                          type="button"
                          onClick={() => saveRating(reservation.session_id, game.game_id, game.copy_id)}
                          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500"
                        >
                          Save Rating
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : sessionGames[reservation.session_id] ? (
            <div className="mt-4 rounded-lg bg-slate-800 px-4 py-3 text-slate-300">No reserved games linked to this session.</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-6">
      <section className="hero-panel glass-panel rounded-[2rem] p-8">
        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/80">Session Timeline</p>
        <h1 className="mt-3 text-4xl font-bold text-white">Track upcoming bookings and past table nights in one place.</h1>
        <p className="mt-4 max-w-2xl text-slate-300">You can cancel future reservations here and review where each session happened.</p>
      </section>

      {message ? (
        <div className="glass-panel rounded-2xl px-4 py-3 text-sm text-slate-200">
          {message}
        </div>
      ) : null}

      {isLoading ? (
        <div className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-6 text-slate-300">
          Loading reservations...
        </div>
      ) : (
        <>
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-white">Upcoming</h2>
            {upcomingReservations.length ? (
              upcomingReservations.map((reservation) => (
                <ReservationCard
                  key={`${reservation.session_id}-${reservation.start_hour}`}
                  reservation={reservation}
                  allowCancel
                />
              ))
            ) : (
              <div className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-6 text-slate-400">
                No upcoming reservations.
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-white">Past</h2>
            {pastReservations.length ? (
              pastReservations.map((reservation) => (
                <ReservationCard
                  key={`${reservation.session_id}-${reservation.start_hour}`}
                  reservation={reservation}
                  allowCancel={false}
                />
              ))
            ) : (
              <div className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-6 text-slate-400">
                No past reservations.
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default MyReservations;
