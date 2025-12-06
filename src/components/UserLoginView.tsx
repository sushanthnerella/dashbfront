import { useState } from 'react';
import { User, Lock, Eye, EyeOff, LogIn, UserPlus } from 'lucide-react';
import { Input } from './ui/input';
import { Button } from './ui/button';

type AuthSuccess = (user: { username: string; role: string }) => void;

export function UserLoginView({ onAuthSuccess }: { onAuthSuccess?: AuthSuccess }) {
  const [showPassword, setShowPassword] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    // default to receptionist to match typical use
    role: 'receptionist'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Login or Signup
    (async () => {
      try {
        if (isLogin) {
          // Sign in (include chosen role so backend can enforce exact-role access)
          const res = await fetch('http://localhost:8008/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: formData.username, password: formData.password, role: formData.role })
          });

          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || 'Invalid credentials');
          }

          const data = await res.json();
          // Notify parent of auth success
          onAuthSuccess && onAuthSuccess({ username: data.username, role: (data.role || '').toLowerCase() });

        } else {
          // Signup
          if (formData.password !== formData.confirmPassword) {
            alert('Passwords do not match');
            return;
          }

          const res = await fetch('http://localhost:8008/users/new', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: formData.username, full_name: formData.fullName, password: formData.password, role: formData.role })
          });

          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || 'Failed to create account');
          }

          const data = await res.json();
          alert('Account created successfully. You can now sign in.');
          // Switch to login view
          // Notify parent (optional)
          onAuthSuccess && onAuthSuccess({ username: data.username, role: (data.role || '').toLowerCase() });
        }
      } catch (err: any) {
        alert(err.message || 'An error occurred');
      }
    })();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Logo/Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-[#D4A574] flex items-center justify-center shadow-lg shadow-[#D4A574]/30">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
              <text x="24" y="34" textAnchor="middle" fill="#0a0a0a" fontSize="32" fontWeight="bold" fontFamily="Arial, sans-serif">m</text>
            </svg>
          </div>
          <h1 className="text-white text-3xl mb-2">Chakravue AI</h1>
          <p className="text-[#B8B8B8]">{isLogin ? 'Sign in to your account' : 'Create a new account'}</p>
        </div>

        {/* Login/Signup Card */}
        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-8 shadow-2xl shadow-[#D4A574]/10">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Username */}
            <div>
              <label className="text-[#B8B8B8] block mb-2">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#8B8B8B]" />
                <Input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white focus:border-[#D4A574] focus:ring-1 focus:ring-[#D4A574] transition-all"
                  placeholder="Enter your username"
                  required
                />
              </div>
            </div>

            {/* Full Name - Only for signup */}
            {!isLogin && (
              <div>
                <label className="text-[#B8B8B8] block mb-2">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#8B8B8B]" />
                  <Input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white focus:border-[#D4A574] focus:ring-1 focus:ring-[#D4A574] transition-all"
                    placeholder="Enter your full name"
                    required
                  />
                </div>
              </div>
            )}

            {/* Role - Only for signup */}
            {!isLogin && (
              <div>
                <label className="text-[#B8B8B8] block mb-2">
                  Role
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-4 py-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white focus:border-[#D4A574] focus:ring-1 focus:ring-[#D4A574] transition-all"
                  required
                >
                  <option value="receptionist" className="bg-[#1a1a1a]">Receptionist</option>
                  <option value="opd" className="bg-[#1a1a1a]">OPD</option>
                  <option value="doctor" className="bg-[#1a1a1a]">Doctor</option>
                  <option value="patient" className="bg-[#1a1a1a]">Patient</option>
                </select>
              </div>
            )}

            {/* Password */}
            <div>
              <label className="text-[#B8B8B8] block mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#8B8B8B]" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full pl-10 pr-12 py-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white focus:border-[#D4A574] focus:ring-1 focus:ring-[#D4A574] transition-all"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-[#8B8B8B] hover:text-[#D4A574] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Confirm Password - Only for signup */}
            {!isLogin && (
              <div>
                <label className="text-[#B8B8B8] block mb-2">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#8B8B8B]" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white focus:border-[#D4A574] focus:ring-1 focus:ring-[#D4A574] transition-all"
                    placeholder="Confirm your password"
                    required
                  />
                </div>
              </div>
            )}

            {/* Role selector while logging in */}
            {isLogin && (
              <div className="flex flex-col gap-3">
                <div className="text-[#B8B8B8]">Sign in as</div>
                <div className="grid grid-cols-4 gap-2">
                  <button type="button" onClick={() => setFormData({ ...formData, role: 'receptionist' })} className={`px-2 py-2 rounded-lg ${formData.role === 'receptionist' ? 'bg-[#D4A574] text-black' : 'bg-[#1a1a1a] text-[#B8B8B8]'} transition-all` }>
                    <User className="w-5 h-5 mx-auto mb-1" />
                    <span className="text-xs">Receptionist</span>
                  </button>
                  <button type="button" onClick={() => setFormData({ ...formData, role: 'opd' })} className={`px-2 py-2 rounded-lg ${formData.role === 'opd' ? 'bg-[#D4A574] text-black' : 'bg-[#1a1a1a] text-[#B8B8B8]'} transition-all` }>
                    <User className="w-5 h-5 mx-auto mb-1" />
                    <span className="text-xs">OPD</span>
                  </button>
                  <button type="button" onClick={() => setFormData({ ...formData, role: 'doctor' })} className={`px-2 py-2 rounded-lg ${formData.role === 'doctor' ? 'bg-[#D4A574] text-black' : 'bg-[#1a1a1a] text-[#B8B8B8]'} transition-all` }>
                    <User className="w-5 h-5 mx-auto mb-1" />
                    <span className="text-xs">Doctor</span>
                  </button>
                  <button type="button" onClick={() => setFormData({ ...formData, role: 'patient' })} className={`px-2 py-2 rounded-lg ${formData.role === 'patient' ? 'bg-[#D4A574] text-black' : 'bg-[#1a1a1a] text-[#B8B8B8]'} transition-all` }>
                    <User className="w-5 h-5 mx-auto mb-1" />
                    <span className="text-xs">Patient</span>
                  </button>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full py-3 bg-[#D4A574] text-[#0a0a0a] rounded-lg hover:bg-[#C9955E] transition-all shadow-lg shadow-[#D4A574]/30 hover:shadow-[#D4A574]/50 font-semibold"
            >
              <span className="flex items-center justify-center gap-2">
                {isLogin ? (
                  <>
                    <LogIn className="w-5 h-5" />
                    <span className="text-[#0a0a0a] font-semibold">Sign In</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-5 h-5" />
                    <span className="text-[#0a0a0a] font-semibold">Create Account</span>
                  </>
                )}
              </span>
            </Button>
          </form>

          {/* Toggle Login/Signup */}
          <div className="mt-6 text-center">
            <p className="text-[#B8B8B8]">
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-[#D4A574] hover:text-[#C9955E] transition-colors font-medium"
              >
                {isLogin ? 'Sign Up' : 'Sign In'}
              </button>
            </p>
          </div>
        </div>

        {/* Quick Access removed — role selection is in the main form above */}

        {/* Footer */}
        <div className="mt-6 text-center">
          <p className="text-[#8B8B8B] text-xs">
            © 2025 Ophthalmology EMR System. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}