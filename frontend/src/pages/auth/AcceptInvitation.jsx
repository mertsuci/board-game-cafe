import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, ArrowRight, CheckCircle, AlertCircle } from 'lucide-react';

const AcceptInvitation = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [step, setStep] = useState('loading'); // loading, register, login, success, error
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loginData, setLoginData] = useState({
    email: '',
    password: ''
  });
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [invitationInfo, setInvitationInfo] = useState(null);

  useEffect(() => {
    // Validate token on component mount
    if (!token) {
      setStep('error');
      setMessage('No invitation token provided. Invalid link.');
      return;
    }

    // Here you could validate the token with the backend if needed
    // For now, we'll proceed to either login or register step
    const userJson = localStorage.getItem('user');
    if (userJson) {
      // User is already logged in
      setStep('login');
      setMessage('You are already logged in. Click accept to claim your staff role.');
    } else {
      // User needs to register or login
      setStep('register');
    }
  }, [token]);

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    // Validate
    if (!formData.username || !formData.email || !formData.password) {
      setMessage("All fields are required");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setMessage("Passwords do not match");
      return;
    }
    if (formData.password.length < 6) {
      setMessage("Password must be at least 6 characters");
      return;
    }

    setIsLoading(true);

    try {
      // Accept invitation with registration
      const response = await fetch('http://localhost:8000/api/accept-invitation/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          email: formData.email,
          username: formData.username,
          password: formData.password
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Store user info and role
        localStorage.setItem('user', JSON.stringify(data.user));
        
        if (data.user.role === 'admin') {
          localStorage.setItem('adminName', formData.username);
        } else if (data.user.role === 'employee') {
          localStorage.setItem('employeeName', formData.username);
        }

        setStep('success');
        setMessage("Invitation accepted! Redirecting to your dashboard...");
        setInvitationInfo(data.user);

        setTimeout(() => {
          const dashboardMap = {
            admin: '/admin/dashboard',
            employee: '/employee/dashboard',
          };
          navigate(dashboardMap[data.user.role] || '/user/dashboard');
        }, 2000);
      } else {
        setMessage(data.error || "Failed to accept invitation");
      }
    } catch (err) {
      setMessage("Server error: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!loginData.email || !loginData.password) {
      setMessage("Email and password are required");
      return;
    }

    setIsLoading(true);

    try {
      // First login
      const loginResponse = await fetch('http://localhost:8000/api/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginData.email,
          password: loginData.password,
        }),
      });

      const loginData_resp = await loginResponse.json();

      if (!loginResponse.ok) {
        setMessage(loginData_resp.error || "Login failed");
        setIsLoading(false);
        return;
      }

      // Then accept invitation
      const acceptResponse = await fetch('http://localhost:8000/api/accept-invitation/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          email: loginData.email,
        }),
      });

      const acceptData = await acceptResponse.json();

      if (acceptResponse.ok) {
        // Update user info with new role
        const updatedUser = {
          ...loginData_resp.user,
          role: acceptData.user.role
        };
        localStorage.setItem('user', JSON.stringify(updatedUser));

        if (acceptData.user.role === 'admin') {
          localStorage.setItem('adminName', loginData_resp.user.username);
        } else if (acceptData.user.role === 'employee') {
          localStorage.setItem('employeeName', loginData_resp.user.username);
        }

        setStep('success');
        setMessage("Invitation accepted! Redirecting to your dashboard...");
        setInvitationInfo(acceptData.user);

        setTimeout(() => {
          const dashboardMap = {
            admin: '/admin/dashboard',
            employee: '/employee/dashboard',
          };
          navigate(dashboardMap[acceptData.user.role] || '/user/dashboard');
        }, 2000);
      } else {
        setMessage(acceptData.error || "Failed to accept invitation");
      }
    } catch (err) {
      setMessage("Server error: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (step === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-400">Validating invitation...</p>
        </div>
      </div>
    );
  }

  if (step === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-white/20">
          <div className="flex justify-center mb-4">
            <AlertCircle size={48} className="text-red-400" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2 text-center">Invalid Invitation</h1>
          <p className="text-slate-400 text-center mb-6">{message}</p>
          <button
            onClick={() => navigate('/login')}
            className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (step === 'success') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-white/20">
          <div className="flex justify-center mb-4">
            <CheckCircle size={48} className="text-green-400" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2 text-center">Invitation Accepted!</h1>
          <p className="text-slate-400 text-center mb-2">Welcome to the team!</p>
          {invitationInfo && (
            <p className="text-center text-blue-400 font-medium mb-6">
              Role: <span className="capitalize">{invitationInfo.role}</span>
            </p>
          )}
          <p className="text-slate-500 text-center text-sm">{message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-white/20">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Join the Team</h1>
          <p className="text-slate-400">
            {step === 'register' 
              ? 'Create an account to accept this invitation' 
              : 'Login to accept this invitation'}
          </p>
        </div>

        {message && (
          <div className={`p-3 rounded-lg text-sm text-center mb-4 ${
            message.includes('error') || message.includes('failed')
              ? 'bg-red-900/50 text-red-200 border border-red-700' 
              : 'bg-blue-900/50 text-blue-200 border border-blue-700'
          }`}>
            {message}
          </div>
        )}

        {step === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            {/* Username */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300 ml-1">Username</label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  required
                  className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-2.5 px-10 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  placeholder="Your username"
                  value={formData.username}
                  onChange={(e) => setFormData({...formData, username: e.target.value})}
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300 ml-1">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                <input
                  type="email"
                  required
                  className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-2.5 px-10 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  placeholder="your@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300 ml-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                <input
                  type="password"
                  required
                  className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-2.5 px-10 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                />
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300 ml-1">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                <input
                  type="password"
                  required
                  className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-2.5 px-10 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 rounded-xl flex items-center justify-center space-x-2 transition-all mt-4 disabled:opacity-70"
            >
              {isLoading ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Accept Invitation</span>
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>
        )}

        {step === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {/* Email */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300 ml-1">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                <input
                  type="email"
                  required
                  className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-2.5 px-10 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  placeholder="your@email.com"
                  value={loginData.email}
                  onChange={(e) => setLoginData({...loginData, email: e.target.value})}
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300 ml-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                <input
                  type="password"
                  required
                  className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-2.5 px-10 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  placeholder="••••••••"
                  value={loginData.password}
                  onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 rounded-xl flex items-center justify-center space-x-2 transition-all mt-4 disabled:opacity-70"
            >
              {isLoading ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Accept Invitation</span>
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-slate-400 text-xs">
          {step === 'register' 
            ? 'Already have an account? ' 
            : 'Need to create an account? '}
          <button
            onClick={() => setStep(step === 'register' ? 'login' : 'register')}
            className="text-blue-400 font-medium hover:underline"
          >
            {step === 'register' ? 'Login' : 'Register'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default AcceptInvitation;
