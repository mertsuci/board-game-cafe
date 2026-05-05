import React, { useEffect, useState } from 'react';
import { Mail, Phone, User, Briefcase, Clock } from 'lucide-react';

const EmployeeProfile = () => {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userId = user.id;

  useEffect(() => {
    const loadProfile = async () => {
      if (!userId) {
        setError('User not found');
        return;
      }

      try {
        const response = await fetch(`http://localhost:8000/api/employees/${userId}/`);
        const data = await response.json();
        if (response.ok) {
          setProfile(data.profile);
        } else {
          setError(data.error || 'Failed to load profile');
        }
      } catch (err) {
        setError(`Error: ${err.message}`);
      }
    };

    loadProfile();
  }, [userId]);

  if (error) {
    return (
      <div className="bg-slate-800 rounded-lg p-6 border border-slate-700 text-slate-300">
        {error}
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="bg-slate-800 rounded-lg p-6 border border-slate-700 text-slate-300">
        Loading profile...
      </div>
    );
  }

  const registrationDate = profile.registration_date
    ? new Date(profile.registration_date).toLocaleDateString()
    : '---';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Employee Profile</h1>
        <p className="text-slate-400">View your account and role details</p>
      </div>

      <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
        <div className="flex items-center space-x-4 mb-6">
          <div className="h-16 w-16 bg-slate-700 rounded-full flex items-center justify-center">
            <User className="text-slate-300" size={28} />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-white">{profile.full_name}</h2>
            <p className="text-slate-400">{profile.position || 'Employee'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center space-x-3 text-slate-300">
            <Mail size={18} className="text-slate-400" />
            <span>{profile.email}</span>
          </div>
          <div className="flex items-center space-x-3 text-slate-300">
            <Phone size={18} className="text-slate-400" />
            <span>{profile.phone || '---'}</span>
          </div>
          <div className="flex items-center space-x-3 text-slate-300">
            <Briefcase size={18} className="text-slate-400" />
            <span>Branch ID: {profile.branch_id ?? '---'}</span>
          </div>
          <div className="flex items-center space-x-3 text-slate-300">
            <Clock size={18} className="text-slate-400" />
            <span>Joined: {registrationDate}</span>
          </div>
        </div>
      </div>

      <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Shift Details</h3>
        {profile.shifts && profile.shifts.length > 0 ? (
          <div className="space-y-3">
            {profile.shifts.map((shift) => (
              <div key={shift.shift_id} className="flex items-center justify-between text-slate-300">
                <span>{shift.day_of_week}</span>
                <span>{shift.start_time} - {shift.end_time}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-400">No shifts assigned yet.</p>
        )}
      </div>
    </div>
  );
};

export default EmployeeProfile;
