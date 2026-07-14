import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useGameState } from '../../hooks/useGameState';
import { Users, HelpCircle, FileText, Zap } from 'lucide-react';

export default function AdminDashboard() {
  const { gameState, activeQuestion } = useGameState();
  const [stats, setStats] = useState({
    teams: 0,
    questions: 0,
    submissions: 0,
  });

  useEffect(() => {
    async function fetchStats() {
      const [teamsRes, qRes, subRes] = await Promise.all([
        supabase.from('teams').select('*', { count: 'exact', head: true }),
        supabase.from('questions').select('*', { count: 'exact', head: true }),
        supabase.from('submissions').select('*', { count: 'exact', head: true }),
      ]);

      setStats({
        teams: teamsRes.count || 0,
        questions: qRes.count || 0,
        submissions: subRes.count || 0,
      });
    }

    fetchStats();
  }, []);

  return (
    <div className="animate-fade-in space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-panel p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Total Teams</h3>
            <Users className="w-5 h-5 text-stellar-accentLight" />
          </div>
          <p className="text-3xl font-bold bg-gradient-to-r from-stellar-accent to-fuchsia-400 bg-clip-text text-transparent">
            {stats.teams}
          </p>
        </div>

        <div className="glass-panel p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Questions</h3>
            <HelpCircle className="w-5 h-5 text-stellar-teal" />
          </div>
          <p className="text-3xl font-bold bg-gradient-to-r from-stellar-teal to-emerald-400 bg-clip-text text-transparent">
            {stats.questions}
          </p>
        </div>

        <div className="glass-panel p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Submissions</h3>
            <FileText className="w-5 h-5 text-orange-400" />
          </div>
          <p className="text-3xl font-bold bg-gradient-to-r from-orange-400 to-red-400 bg-clip-text text-transparent">
            {stats.submissions}
          </p>
        </div>

        <div className="glass-panel p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Game Status</h3>
            <Zap className={`w-5 h-5 ${gameState?.status === 'active' ? 'text-stellar-teal animate-pulse' : 'text-gray-500'}`} />
          </div>
          <div className="mt-1">
            {gameState?.status === 'active' ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-stellar-teal/20 text-stellar-teal border border-stellar-teal/30">
                <span className="w-1.5 h-1.5 rounded-full bg-stellar-teal animate-pulse" />
                ACTIVE
              </span>
            ) : gameState?.status === 'locked' ? (
               <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-500/20 text-orange-400 border border-orange-500/30">
                LOCKED
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-500/20 text-gray-400 border border-gray-500/30">
                WAITING
              </span>
            )}
          </div>
        </div>
      </div>

      {gameState?.status === 'active' && activeQuestion && (
        <div className="glass-panel-glow p-8 mt-8 border-stellar-accent/30">
          <h2 className="text-lg font-semibold text-stellar-accentLight mb-2 flex items-center gap-2">
            <Zap className="w-5 h-5" /> Currently Active Question
          </h2>
          <p className="text-xl font-medium mt-4">
            {activeQuestion.question_text}
          </p>
        </div>
      )}
    </div>
  );
}
