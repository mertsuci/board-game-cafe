import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Mail, Phone, User, ShoppingBag, CalendarDays } from 'lucide-react';

import { apiRequest, getCurrentUser } from '../../lib/api';

const Profile = () => {
  const currentUser = getCurrentUser();
  const [loyalty, setLoyalty] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [orderDetails, setOrderDetails] = useState({});
  const [loadingOrderId, setLoadingOrderId] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      if (!currentUser?.id) {
        setMessage('Please log in again to view your profile.');
        return;
      }

      try {
        const [loyaltyData, reservationData, orderData] = await Promise.all([
          apiRequest(`/loyalty/${currentUser.id}/`),
          apiRequest(`/my-reservations/?customer_id=${currentUser.id}`),
          apiRequest(`/orders/user/?user_id=${currentUser.id}`),
        ]);

        setLoyalty(loyaltyData.profile);
        setReservations(reservationData.reservations || []);
        setOrders(orderData.orders || []);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadProfile();
  }, [currentUser?.id]);

  const toggleOrderDetails = async (orderId) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null);
      return;
    }

    setExpandedOrderId(orderId);
    if (orderDetails[orderId]) {
      return;
    }

    try {
      setLoadingOrderId(orderId);
      const data = await apiRequest(`/orders/${orderId}/`);
      setOrderDetails((current) => ({
        ...current,
        [orderId]: data.order_details || [],
      }));
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoadingOrderId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="hero-panel glass-panel rounded-[2rem] p-8">
        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/80">Player Profile</p>
        <h1 className="mt-3 text-4xl font-bold text-white">Your account history, table nights, and cafe activity in one view.</h1>
        <p className="mt-4 max-w-2xl text-slate-300">This page now acts like a real customer hub instead of a placeholder profile.</p>
      </section>

      {message ? (
        <div className="glass-panel rounded-2xl px-4 py-3 text-sm text-slate-200">
          {message}
        </div>
      ) : null}

      <div className="glass-panel rounded-3xl p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="h-16 w-16 rounded-full bg-slate-700 flex items-center justify-center">
            <User className="text-slate-300" size={28} />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-white">{currentUser?.username || 'Customer'}</h2>
            <p className="text-slate-400">{currentUser?.email || 'No email'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-slate-300">
          <div className="flex items-center gap-3">
            <Mail size={18} className="text-slate-400" />
            <span>{currentUser?.email || 'No email'}</span>
          </div>
          <div className="flex items-center gap-3">
            <Phone size={18} className="text-slate-400" />
            <span>Not provided</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="metric-card glass-panel rounded-3xl p-5">
          <p className="text-slate-400 text-sm">Loyalty Tier</p>
          <p className="text-2xl font-bold text-white mt-1">{loyalty?.tier_name || 'Bronze'}</p>
        </div>
        <div className="metric-card glass-panel rounded-3xl p-5">
          <p className="text-slate-400 text-sm">Points</p>
          <p className="text-2xl font-bold text-white mt-1">{loyalty?.loyality_point || 0}</p>
        </div>
        <div className="metric-card glass-panel rounded-3xl p-5">
          <p className="text-slate-400 text-sm">Orders Placed</p>
          <p className="text-2xl font-bold text-white mt-1">{orders.length}</p>
        </div>
      </div>

      <div className="glass-panel rounded-3xl p-6">
        <h2 className="text-xl font-semibold text-white mb-4">Recent Reservations</h2>
        <div className="space-y-3">
          {reservations.length ? (
            reservations.slice(0, 5).map((reservation) => (
              <div key={`${reservation.date}-${reservation.start_hour}-${reservation.table_id}`} className="rounded-lg bg-slate-700 px-4 py-3">
                <p className="font-medium text-white">{reservation.branch_name} • Table {reservation.table_id}</p>
                <p className="text-sm text-slate-300 mt-1">
                  {reservation.date} • {reservation.start_hour?.slice(0, 5)} - {reservation.end_hour?.slice(0, 5)}
                </p>
              </div>
            ))
          ) : (
            <div className="rounded-lg bg-slate-700 px-4 py-3 text-slate-300">No reservations yet.</div>
          )}
        </div>
      </div>

      <div className="glass-panel rounded-3xl p-6">
        <h2 className="text-xl font-semibold text-white mb-4">Past Orders</h2>
        <div className="space-y-3">
          {orders.length ? (
            orders.map((order) => (
              <div key={order.order_id} className="rounded-lg bg-slate-700 px-4 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-white inline-flex items-center gap-2">
                      <ShoppingBag size={16} />
                      Order #{order.order_id}
                    </p>
                    <p className="text-sm text-slate-300 mt-1">{order.items_summary || 'No items listed'}</p>
                    <p className="text-xs text-slate-400 mt-2 inline-flex items-center gap-2">
                      <CalendarDays size={14} />
                      {order.timestamp}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-wide text-slate-400">{order.order_status}</p>
                    <p className="text-lg font-semibold text-emerald-300 mt-1">{Number(order.total_price || 0).toFixed(2)} TL</p>
                  </div>
                </div>

                <button
                  onClick={() => toggleOrderDetails(order.order_id)}
                  className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-blue-400 hover:underline"
                >
                  {expandedOrderId === order.order_id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  {expandedOrderId === order.order_id ? 'Hide item details' : 'Show item details'}
                </button>

                {expandedOrderId === order.order_id ? (
                  <div className="mt-4 rounded-lg border border-slate-600 bg-slate-800 p-4">
                    {loadingOrderId === order.order_id ? (
                      <p className="text-sm text-slate-300">Loading order items...</p>
                    ) : (
                      <div className="space-y-3">
                        {(orderDetails[order.order_id] || []).map((item, index) => (
                          <div key={`${order.order_id}-${item.item_id}-${index}`} className="flex items-center justify-between gap-3">
                            <div>
                              <p className="text-white font-medium">{item.item_name}</p>
                              <p className="text-sm text-slate-400">
                                {item.quantity} x {Number(item.unit_price || 0).toFixed(2)} TL
                              </p>
                            </div>
                            <p className="text-sm font-semibold text-slate-200">
                              {Number(item.line_total || 0).toFixed(2)} TL
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            ))
          ) : (
            <div className="rounded-lg bg-slate-700 px-4 py-3 text-slate-300">No past orders yet.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
