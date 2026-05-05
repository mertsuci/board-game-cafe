import React, { useEffect, useState } from 'react';
import { Bell, CalendarClock, ShoppingBag } from 'lucide-react';

import { apiRequest, getCurrentUser } from '../../lib/api';

const Notifications = () => {
  const currentUser = getCurrentUser();
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadNotifications = async () => {
      if (!currentUser?.id) {
        setMessage('Please log in again to see your activity.');
        return;
      }

      try {
        const [reservationsData, ordersData, tournamentsData] = await Promise.all([
          apiRequest(`/my-reservations/?customer_id=${currentUser.id}`),
          apiRequest(`/orders/user/?user_id=${currentUser.id}`),
          apiRequest(`/tournaments/?user_id=${currentUser.id}`),
        ]);

        const reservationItems = (reservationsData.reservations || []).map((reservation) => ({
          id: `reservation-${reservation.date}-${reservation.start_hour}-${reservation.table_id}`,
          kind: 'reservation',
          title: `Reservation at ${reservation.branch_name}`,
          body: `Table ${reservation.table_id} on ${reservation.date} from ${reservation.start_hour?.slice(0, 5)} to ${reservation.end_hour?.slice(0, 5)}.`,
          date: reservation.date,
        }));

        const orderItems = (ordersData.orders || []).map((order) => ({
          id: `order-${order.order_id}`,
          kind: 'order',
          title: `Order #${order.order_id} recorded`,
          body: order.items_summary || 'Your order was saved successfully.',
          date: order.timestamp,
        }));

        const tournamentItems = (tournamentsData.tournaments || [])
          .filter((tournament) => tournament.is_joined || tournament.rank_position || tournament.prize_awarded)
          .map((tournament) => ({
            id: `tournament-${tournament.tournament_id}-${tournament.status}`,
            kind: 'tournament',
            title: tournament.prize_awarded
              ? `Tournament reward: ${tournament.title}`
              : `Tournament update: ${tournament.title}`,
            body: tournament.prize_awarded
              ? `You finished at rank #${tournament.rank_position || '-'} and earned: ${tournament.prize_awarded}.`
              : `You are registered for ${tournament.title}. Status: ${tournament.status}.`,
            date: tournament.end_date || tournament.start_date,
          }));

        const mergedItems = [...orderItems, ...reservationItems, ...tournamentItems].sort((left, right) =>
          String(right.date || '').localeCompare(String(left.date || '')),
        );
        setItems(mergedItems);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadNotifications();
  }, [currentUser?.id]);

  return (
    <div className="space-y-6">
      <section className="hero-panel glass-panel rounded-[2rem] p-8">
        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/80">Activity Feed</p>
        <h1 className="mt-3 text-4xl font-bold text-white">Follow your latest bookings and orders without digging through pages.</h1>
        <p className="mt-4 max-w-2xl text-slate-300">This acts like a lightweight inbox for customer-side activity across the cafe app.</p>
      </section>

      {message ? (
        <div className="glass-panel rounded-2xl px-4 py-3 text-sm text-slate-200">
          {message}
        </div>
      ) : null}

      <div className="space-y-4">
        {items.length ? (
          items.map((item) => (
            <div key={item.id} className="glass-panel rounded-3xl p-4">
              <div className="flex items-start gap-4">
                <div className="mt-1">
                  {item.kind === 'order' ? (
                    <ShoppingBag className="text-emerald-400" size={20} />
                  ) : (
                    <CalendarClock className="text-blue-400" size={20} />
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-white">{item.title}</p>
                  <p className="text-sm text-slate-300 mt-1">{item.body}</p>
                  <p className="text-xs text-slate-400 mt-2">{item.date}</p>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="glass-panel rounded-3xl px-4 py-8 text-center text-slate-300">
            <Bell className="mx-auto mb-3 text-slate-400" size={28} />
            No notifications yet.
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
