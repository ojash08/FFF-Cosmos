import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../components/ui/Toast';
import { Zap } from 'lucide-react';

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();
  const { user, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && profile && !authLoading) {
      if (profile.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/participant', { replace: true });
      }
    }
  }, [user, profile, authLoading, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isRegister) {
        if (!teamName.trim()) throw new Error('Team name is required');
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              team_name: teamName.trim(),
            }
          }
        });
        if (error) {
          // If the error is about unique constraint, we can give a friendlier message
          if (error.message.includes('duplicate key value') || error.message.includes('unique constraint')) {
            throw new Error('This team name is already taken. Please choose another.');
          }
          throw error;
        }
        addToast('Registration successful! Logging in...', 'success');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (error: any) {
      addToast(error.message || (isRegister ? 'Failed to register' : 'Failed to login'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background stars */}
      <div className="absolute inset-0 z-0">
        {Array.from({ length: 30 }).map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white/40 animate-pulse"
            style={{
              width: Math.random() * 3 + 1 + 'px',
              height: Math.random() * 3 + 1 + 'px',
              top: Math.random() * 100 + '%',
              left: Math.random() * 100 + '%',
              animationDelay: Math.random() * 3 + 's',
            }}
          />
        ))}
      </div>

      <div className="glass-panel-glow w-full max-w-md p-8 relative z-10 animate-fade-in">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/5 border border-white/10 mb-4 shadow-[0_0_30px_rgba(108,92,231,0.3)]">
            <Zap className="w-8 h-8 text-stellar-accentLight" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-stellar-accentLight to-fuchsia-400 bg-clip-text text-transparent">
            Stellar Hack
          </h1>
          <p className="text-gray-400 font-medium mt-1">Fastest Finger First</p>
        </div>

        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setIsRegister(false)}
            className={`flex-1 pb-2 text-sm font-semibold border-b-2 transition-colors ${!isRegister ? 'border-stellar-accentLight text-stellar-accentLight' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
          >
            Sign In
          </button>
          <button
            onClick={() => setIsRegister(true)}
            className={`flex-1 pb-2 text-sm font-semibold border-b-2 transition-colors ${isRegister ? 'border-stellar-accentLight text-stellar-accentLight' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
          >
            Register Team
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {isRegister && (
            <div className="animate-fade-in">
              <label className="input-label" htmlFor="teamName">Team Name</label>
              <input
                id="teamName"
                type="text"
                required={isRegister}
                className="input-field"
                placeholder="Awesome Hackers"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                disabled={loading}
              />
            </div>
          )}

          <div>
            <label className="input-label" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
              className="input-field"
              placeholder="team@stellarhack.dev"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
          </div>
          
          <div>
            <label className="input-label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              required
              className="input-field"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full mt-2"
          >
            {loading ? 'Processing...' : isRegister ? 'Register Team' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
