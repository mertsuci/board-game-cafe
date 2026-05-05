import React, { useEffect, useState } from 'react';
import { Mail, Phone, User, Briefcase, Clock } from 'lucide-react';

import { apiRequest, getCurrentUser } from '../../lib/api';
import { pushToast } from '../../lib/toast';

const EmployeeProfile = () => {
  const currentUser = getCurrentUser();
  const [profile, setProfile] = useState(null);
  const [branches, setBranches] = useState([]);
  const [branchDraft, setBranchDraft] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      if (!currentUser?.id) {
        setError('User not found');
        return;
      }

      try {
        const [profileData, branchData] = await Promise.all([
          apiRequest(`/employees/${currentUser.id}/`),
          apiRequest('/branches/'),
        ]);
        setProfile(profileData.profile);
        setBranchDraft(profileData.profile?.branch_id == null ? '' : String(profileData.profile.branch_id));
        setBranches(branchData.branches || []);
      } catch (err) {
        setError(err.message);
      }
    };

    loadProfile();
  }, [currentUser?.id]);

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

  const saveProfile = async () => {
    try {
      const data = await apiRequest(`/employees/${currentUser.id}/profile/`, {
        method: 'PATCH',
        body: JSON.stringify({
          branch_id: branchDraft === '' ? null : Number(branchDraft),
        }),
      });
      setProfile(data.profile);
      pushToast('Employee profile updated.', 'success');
    } catch (err) {
      setError(err.message);
    }
  };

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
        <h3 className="text-lg font-semibold text-white mb-4">Edit Profile</h3>
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4">
          <select
            value={branchDraft}
            onChange={(e) => setBranchDraft(e.target.value)}
            className="w-full rounded-lg border border-slate-600 bg-slate-700 px-4 py-2 text-white"
          >
            <option value="">No branch assigned</option>
            {branches.map((branch) => (
              <option key={branch.branch_id} value={branch.branch_id}>
                {branch.name}
              </option>
            ))}
          </select>
          <button onClick={saveProfile} className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-500">
            Save Branch
          </button>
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
