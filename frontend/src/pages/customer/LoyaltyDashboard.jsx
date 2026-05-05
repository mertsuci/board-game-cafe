import React, { useEffect, useState } from 'react';
import { Gift, ShieldCheck, Sparkles } from 'lucide-react';

import { apiRequest, getCurrentUser } from '../../lib/api';

export default function LoyaltyDashboard() {
  const currentUser = getCurrentUser();
  const [profile, setProfile] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      if (!currentUser?.id) {
        setMessage('Please log in again to see your loyalty profile.');
        return;
      }

      try {
        const data = await apiRequest(`/loyalty/${currentUser.id}/`);
        setProfile(data.profile);
      } catch (error) {
        setMessage(error.message);
      }
    };

    loadProfile();
  }, []);

  return (
    <div className="space-y-6">
      <section className="hero-panel glass-panel rounded-[2rem] p-8">
        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/80">Loyalty Program</p>
        <h1 className="mt-3 text-4xl font-bold text-white">See how often you play, and let the perks catch up.</h1>
        <p className="mt-4 max-w-2xl text-slate-300">Your tier, points, and discount benefits are gathered here in a cleaner summary view.</p>
      </section>

      {message ? (
        <div className="glass-panel rounded-2xl px-4 py-3 text-sm text-slate-200">
          {message}
        </div>
      ) : null}

      {profile ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="metric-card glass-panel rounded-3xl p-6">
            <div className="flex items-center gap-3">
              <Sparkles className="text-amber-300" />
              <div>
                <p className="text-sm text-slate-400">Current Tier</p>
                <h2 className="text-2xl font-semibold text-white">{profile.tier_name || 'Bronze'}</h2>
              </div>
            </div>
          </div>

          <div className="metric-card glass-panel rounded-3xl p-6">
            <div className="flex items-center gap-3">
              <Gift className="text-emerald-300" />
              <div>
                <p className="text-sm text-slate-400">Points</p>
                <h2 className="text-2xl font-semibold text-white">{profile.loyality_point}</h2>
              </div>
            </div>
          </div>

          <div className="metric-card glass-panel rounded-3xl p-6">
            <div className="flex items-center gap-3">
              <ShieldCheck className="text-blue-300" />
              <div>
                <p className="text-sm text-slate-400">Discount</p>
                <h2 className="text-2xl font-semibold text-white">{profile.discount_rate || 0}%</h2>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
