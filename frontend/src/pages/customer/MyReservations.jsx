import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, MapPin, Users, Trash2 } from 'lucide-react';

import { apiRequest, getCurrentUser } from '../../lib/api';

const MyReservations = () => {
  const currentUser = getCurrentUser();
  const [reservations, setReservations] = useState([]);
  const [sessionGames, setSessionGames] = useState({});
  const [ratingDrafts, setRatingDrafts] = useState({});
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
    } catch (error) {
      setMessage(error.message);
    }
  };

  const loadSessionGames = async (sessionId) => {
    if (!sessionId || sessionGames[sessionId]) return;
    try {
      const data = await apiRequest(`/session-game-copies/${sessionId}/?user_id=${currentUser.id}`);
      setSessionGames((current) => ({ ...current, [sessionId]: data.game_copies || [] }));
      setRatingDrafts((current) => {
        const next = { ...current };
        (data.game_copies || []).forEach((game) => {
          next[`${sessionId}-${game.game_id}`] = {
            rating: game.user_rating || 5,
            comment: game.user_comment || '',
          };
        });
        return next;
      });
    } catch (error) {
      setMessage(error.message);
    }
  };

  const saveRating = async (sessionId, gameId) => {
    const draft = ratingDrafts[`${sessionId}-${gameId}`];
    if (!draft) return;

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
      setMessage('Game rating saved.');
      setSessionGames((current) => ({
        ...current,
        [sessionId]: (current[sessionId] || []).map((game) =>
          game.game_id === gameId
            ? { ...game, user_rating: draft.rating, user_comment: draft.comment }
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
      </div>

      {reservation.session_id ? (
        <div className="mt-5 border-t border-slate-700 pt-4">
          <button
            onClick={() => loadSessionGames(reservation.session_id)}
            className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-medium text-white hover:bg-slate-600"
          >
            {sessionGames[reservation.session_id] ? 'Refresh Reserved Games' : 'Load Reserved Games'}
          </button>

          {sessionGames[reservation.session_id]?.length ? (
            <div className="mt-4 space-y-3">
              {sessionGames[reservation.session_id].map((game) => {
                const draftKey = `${reservation.session_id}-${game.game_id}`;
                const draft = ratingDrafts[draftKey] || { rating: 5, comment: '' };
                return (
                  <div key={`${reservation.session_id}-${game.game_id}-${game.copy_id}`} className="rounded-2xl bg-slate-800 p-4">
                    <p className="font-medium text-white">
                      {game.game_name} • Copy #{game.copy_id}
                    </p>
                    <p className="text-sm text-slate-400 mt-1">Condition: {game.condition || 'Unknown'}</p>
                    {!allowCancel ? (
                      <div className="mt-4 grid grid-cols-1 md:grid-cols-[140px_1fr_auto] gap-3">
                        <select
                          value={draft.rating}
                          onChange={(e) => setRatingDrafts((current) => ({
                            ...current,
                            [draftKey]: {
                              ...draft,
                              rating: e.target.value,
                            },
                          }))}
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                        >
                          {[1, 2, 3, 4, 5].map((rating) => (
                            <option key={rating} value={rating}>{rating} / 5</option>
                          ))}
                        </select>
                        <input
                          type="text"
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
                          onClick={() => saveRating(reservation.session_id, game.game_id)}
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
