import React, { useState } from 'react';
import { User, Mail, Lock, ShieldCheck, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const [errors, setErrors] = useState({});
  const navigate = useNavigate();

  const validate = () => {
    let newErrors = {};
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirm = "Passwords do not match!";
    }
    if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters.";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (validate()) {
      try {
        const response = await fetch('http://localhost:8000/api/register/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: formData.username,
            email: formData.email,
            password: formData.password
          }),
        });

        const data = await response.json();

        if (response.ok) {
          alert("Registration Successful! Please login.");
          navigate('/login');
        } else {
          alert(data.error || "Registration failed");
        }
      } catch (err) {
        alert("Server connection error");
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-white/20">
        
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Create Account</h1>
          <p className="text-slate-400">Join the Board Game Cafe community</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Username */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300 ml-1">Username</label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
              <input
                type="text"
                className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-2.5 px-10 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                placeholder="TabletopGamer"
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
                className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-2.5 px-10 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                placeholder="gamer@example.com"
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
                className={`w-full bg-slate-800/50 border ${errors.password ? 'border-red-500' : 'border-slate-700'} rounded-xl py-2.5 px-10 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all`}
                placeholder="••••••••"
                onChange={(e) => setFormData({...formData, password: e.target.value})}
              />
            </div>
            {errors.password && <p className="text-red-400 text-[10px] ml-2">{errors.password}</p>}
          </div>

          {/* Confirm Password */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300 ml-1">Confirm Password</label>
            <div className="relative">
              <ShieldCheck className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
              <input
                type="password"
                className={`w-full bg-slate-800/50 border ${errors.confirm ? 'border-red-500' : 'border-slate-700'} rounded-xl py-2.5 px-10 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all`}
                placeholder="••••••••"
                onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
              />
            </div>
            {errors.confirm && <p className="text-red-400 text-[10px] ml-2">{errors.confirm}</p>}
          </div>

          <button
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 rounded-xl flex items-center justify-center space-x-2 transition-all mt-4"
          >
            <span>Register Now</span>
            <ArrowRight size={20} />
          </button>
        </form>

        <p className="mt-6 text-center text-slate-400 text-sm">
          Already have an account?{' '}
          <button className="text-emerald-400 font-medium hover:underline">Log In</button>
        </p>
      </div>
    </div>
  );
};

export default Register;