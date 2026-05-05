import React, { useEffect, useMemo, useState } from 'react';
import { Search, ShoppingCart } from 'lucide-react';

import { apiRequest, getCurrentUser } from '../../lib/api';

const Menu = () => {
  const currentUser = getCurrentUser();
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [menuItems, setMenuItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [savedOrders, setSavedOrders] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadItems = async () => {
      try {
        const requests = [apiRequest('/nutrition/')];
        if (currentUser?.id) {
          requests.push(apiRequest(`/orders/user/?user_id=${currentUser.id}`));
        }

        const [data, orderData] = await Promise.all(requests);
        const normalizedItems = (data.items || []).map((item) => ({
          ...item,
          item_type: item.category || typeof item.is_vegan === 'boolean' ? 'food' : 'beverage',
        }));
        setMenuItems(normalizedItems);
        setSavedOrders(orderData?.orders || []);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadItems();
  }, [currentUser?.id]);

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesFilter = selectedFilter === 'all' || item.item_type === selectedFilter;
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [menuItems, searchQuery, selectedFilter]);

  const cartTotal = useMemo(
    () => cart.reduce((total, item) => total + item.price * item.quantity, 0),
    [cart],
  );

  const addToCart = (item) => {
    setCart((currentCart) => {
      const existingItem = currentCart.find((cartItem) => cartItem.item_id === item.item_id);
      if (existingItem) {
        return currentCart.map((cartItem) =>
          cartItem.item_id === item.item_id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem,
        );
      }

      return [...currentCart, { ...item, quantity: 1 }];
    });
  };

  const updateQuantity = (itemId, nextQuantity) => {
    setCart((currentCart) =>
      currentCart
        .map((item) => (item.item_id === itemId ? { ...item, quantity: nextQuantity } : item))
        .filter((item) => item.quantity > 0),
    );
  };

  const submitOrder = async () => {
    if (!currentUser?.id) {
      setMessage('Please log in again to place an order.');
      return;
    }

    if (!cart.length) {
      setMessage('Add at least one item to your order.');
      return;
    }

    setIsSubmitting(true);
    setMessage('');

    try {
      const orderResponse = await apiRequest('/orders/', {
        method: 'POST',
        body: JSON.stringify({
          customer_id: currentUser.id,
          order_status: 'created',
          total_price: 0,
          timestamp: new Date().toISOString().slice(0, 19).replace('T', ' '),
        }),
      });

      for (const item of cart) {
        await apiRequest('/orders/items/', {
          method: 'POST',
          body: JSON.stringify({
            order_id: orderResponse.order_id,
            item_id: item.item_id,
            quantity: item.quantity,
          }),
        });
      }

      await apiRequest('/orders/total/', {
        method: 'PATCH',
        body: JSON.stringify({ order_id: orderResponse.order_id }),
      });

      const orderData = await apiRequest(`/orders/user/?user_id=${currentUser.id}`);
      setSavedOrders(orderData.orders || []);
      setCart([]);
      setMessage(`Order #${orderResponse.order_id} was saved successfully. You can review it from Profile or Notifications.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="hero-panel glass-panel rounded-[2rem] p-8">
        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/80">Cafe Menu</p>
        <h1 className="mt-3 text-4xl font-bold text-white">Build an order that is ready before the first move.</h1>
        <p className="mt-4 max-w-2xl text-slate-300">
          Browse drinks and bites, keep a live cart, and save each order straight into your profile history.
        </p>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6">
        <div className="space-y-6">
          <div className="glass-panel rounded-3xl p-5 space-y-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input
                type="text"
                placeholder="Search menu items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-slate-900 text-white placeholder-slate-500 border border-slate-800 rounded-lg"
              />
            </div>

            <div className="flex gap-3 flex-wrap">
              {['all', 'beverage', 'food'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setSelectedFilter(filter)}
                  className={`px-5 py-2 rounded-lg font-medium transition-colors ${
                    selectedFilter === filter
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
                  }`}
                >
                  {filter === 'all' ? 'All Items' : filter === 'beverage' ? 'Beverages' : 'Food'}
                </button>
              ))}
            </div>
          </div>

          {message ? (
            <div className="glass-panel rounded-2xl px-4 py-3 text-sm text-slate-200">
              {message}
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              return (
                <div
                  key={item.item_id}
                  className="glass-panel rounded-3xl overflow-hidden"
                >
                  <div className="h-36 bg-gradient-to-br from-cyan-500/20 via-slate-800 to-slate-900 flex items-center justify-center">
                    <span className="text-5xl">{item.item_type === 'food' ? '🍽️' : '🥤'}</span>
                  </div>

                  <div className="p-4 space-y-3">
                    <div>
                      <h3 className="text-white font-semibold text-lg">{item.name}</h3>
                      <p className="text-sm text-slate-400 mt-1">{item.description}</p>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-blue-400 font-bold text-lg">{Number(item.price).toFixed(2)} TL</span>
                      <span className="text-xs rounded-full bg-slate-800/90 px-2 py-1 text-slate-400 capitalize">
                        {item.item_type}
                      </span>
                    </div>

                    <button
                      onClick={() => addToCart(item)}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition-colors"
                    >
                      Add to Order
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="glass-panel rounded-3xl p-5 h-fit sticky top-6">
          <div className="flex items-center gap-2 mb-4">
            <ShoppingCart className="text-blue-400" size={20} />
            <h2 className="text-xl font-semibold text-white">Current Order</h2>
          </div>

          <div className="space-y-3">
            {cart.length ? (
              cart.map((item) => (
                <div key={item.item_id} className="rounded-lg bg-slate-800 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-white">{item.name}</p>
                      <p className="text-sm text-slate-400">{Number(item.price).toFixed(2)} TL each</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQuantity(item.item_id, item.quantity - 1)}
                        className="h-8 w-8 rounded bg-slate-700 text-white"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-white">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.item_id, item.quantity + 1)}
                        className="h-8 w-8 rounded bg-slate-700 text-white"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-lg bg-slate-800 px-4 py-6 text-sm text-slate-400">
                Your cart is empty.
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between text-white mb-4">
              <span>Total</span>
              <span className="font-semibold">{cartTotal.toFixed(2)} TL</span>
            </div>
            <button
              onClick={submitOrder}
              disabled={isSubmitting || !cart.length}
              className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {isSubmitting ? 'Submitting Order...' : 'Place Order'}
            </button>
          </div>

          <div className="mt-6 border-t border-slate-800 pt-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400 mb-3">Recent Saved Orders</h3>
            <div className="space-y-3">
              {savedOrders.length ? (
                savedOrders.slice(0, 3).map((order) => (
                  <div key={order.order_id} className="rounded-lg bg-slate-800 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-white">Order #{order.order_id}</p>
                        <p className="text-xs text-slate-400 mt-1">{order.timestamp}</p>
                        <p className="text-sm text-slate-300 mt-2">{order.items_summary || 'Saved order items'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs uppercase tracking-wide text-slate-400">{order.order_status}</p>
                        <p className="text-sm font-semibold text-emerald-300 mt-1">{Number(order.total_price || 0).toFixed(2)} TL</p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-lg bg-slate-800 px-4 py-4 text-sm text-slate-400">
                  Saved orders will appear here after you place one.
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default Menu;
