import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { useGameState } from '../../hooks/useGameState';
import { useLeaderboard } from '../../hooks/useLeaderboard';
import { useToast } from '../../components/ui/Toast';
import { Zap, Send, LogOut, CheckCircle2, Trophy, Clock } from 'lucide-react';
import { cn } from '../../lib/utils';

export default function ParticipantDashboard() {
  const { profile } = useAuth();
  const { gameState, activeQuestion } = useGameState();
  const { teams } = useLeaderboard();
  const { addToast } = useToast();
  
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<{ is_correct: boolean, points: number } | null>(null);

  // Reset submission state when a new question becomes active
  useEffect(() => {
    if (gameState?.status === 'active' && activeQuestion) {
      setHasSubmitted(false);
      setSubmissionResult(null);
      setAnswer('');
    }
  }, [gameState?.current_question_id, gameState?.status, activeQuestion]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const submitAnswer = async (answerText: string) => {
    if (!answerText.trim() || !activeQuestion || hasSubmitted) return;

    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('submit_answer', {
        p_question_id: activeQuestion.id,
        p_answer: answerText
      });

      if (error) throw error;
      
      if (!data.success) {
        throw new Error(data.error);
      }

      setHasSubmitted(true);
      setSubmissionResult({
        is_correct: data.is_correct,
        points: data.points_awarded
      });

      if (data.is_correct && data.points_awarded > 0) {
        addToast('Correct! You got 5 points!', 'success');
      } else if (data.is_correct) {
        addToast('Correct, but someone else was faster!', 'info');
      } else {
        addToast('Incorrect answer.', 'error');
      }
    } catch (error: any) {
      addToast(error.message || 'Failed to submit', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    submitAnswer(answer);
  };

  const renderWaitingScreen = () => (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center animate-fade-in">
      <div className="relative mb-8">
        <div className="absolute inset-0 bg-stellar-accent/20 blur-3xl rounded-full" />
        <Clock className="w-20 h-20 text-stellar-accentLight animate-pulse relative z-10" />
      </div>
      <h2 className="text-3xl font-bold bg-gradient-to-r from-stellar-accentLight to-fuchsia-400 bg-clip-text text-transparent mb-4">
        Waiting for the next question...
      </h2>
      <p className="text-gray-400 max-w-md mx-auto text-lg">
        Get your fingers ready. The admin will unlock the next question shortly.
      </p>
      
      <div className="mt-12 flex gap-2">
        <span className="w-2 h-2 rounded-full bg-stellar-accent/50 animate-bounce" style={{ animationDelay: '0s' }} />
        <span className="w-2 h-2 rounded-full bg-stellar-accent/50 animate-bounce" style={{ animationDelay: '0.2s' }} />
        <span className="w-2 h-2 rounded-full bg-stellar-accent/50 animate-bounce" style={{ animationDelay: '0.4s' }} />
      </div>
    </div>
  );

  const renderActiveQuestion = () => (
    <div className="max-w-3xl mx-auto animate-slide-up">
      <div className="glass-panel-glow p-8 md:p-12 text-center relative overflow-hidden mb-8">
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-stellar-teal via-stellar-accent to-fuchsia-500" />
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-stellar-teal/10 rounded-full blur-3xl" />
        
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stellar-teal/20 text-stellar-teal text-sm font-semibold mb-6 border border-stellar-teal/30">
          <span className="w-2 h-2 rounded-full bg-stellar-teal animate-pulse" />
          Live Question
        </span>
        
        <h2 className="text-2xl md:text-4xl font-bold leading-tight mb-8">
          {activeQuestion?.question_text}
        </h2>

        {hasSubmitted ? (
          <div className="glass-panel p-6 bg-white/5 border-white/10 max-w-md mx-auto animate-fade-in">
             <div className="flex flex-col items-center gap-3">
               {submissionResult?.is_correct ? (
                 <>
                   <CheckCircle2 className="w-12 h-12 text-stellar-teal" />
                   <h3 className="text-xl font-bold text-stellar-teal">Answer Submitted!</h3>
                   {submissionResult.points > 0 ? (
                     <p className="text-stellar-teal font-medium">+5 Points Awarded (Fastest!)</p>
                   ) : (
                     <p className="text-gray-400">You were correct, but not the fastest.</p>
                   )}
                 </>
               ) : (
                 <>
                   <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center">
                     <span className="text-2xl">❌</span>
                   </div>
                   <h3 className="text-xl font-bold text-red-400">Incorrect Answer</h3>
                   <p className="text-gray-400">Better luck next time!</p>
                 </>
               )}
             </div>
          </div>
        ) : activeQuestion?.type === 'mcq' ? (
          <div className="max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
            {activeQuestion.options?.filter(opt => opt && opt.trim() !== '').map((opt, idx) => (
              <button
                key={idx}
                disabled={submitting}
                onClick={() => submitAnswer(opt)}
                className="p-6 bg-white/5 border border-white/20 rounded-2xl text-lg font-medium text-white hover:bg-white/10 hover:border-stellar-accent hover:scale-[1.02] active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none break-words"
              >
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="max-w-md mx-auto relative group">
            <input
              type="text"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Type your answer here..."
              className="w-full px-6 py-4 bg-white/5 border border-white/20 rounded-2xl text-lg text-center text-white placeholder-gray-500 focus:border-stellar-accent focus:ring-2 focus:ring-stellar-accent/30 outline-none transition-all duration-300"
              autoFocus
              autoComplete="off"
              disabled={submitting}
            />
            <button
              type="submit"
              disabled={submitting || !answer.trim()}
              className="absolute right-2 top-2 bottom-2 aspect-square flex items-center justify-center rounded-xl bg-gradient-to-br from-stellar-accent to-fuchsia-500 text-white disabled:opacity-50 transition-transform hover:scale-105 active:scale-95"
            >
              {submitting ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Send className="w-5 h-5 ml-1" />
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-stellar-dark flex flex-col relative overflow-hidden">
      {/* Header */}
      <header className="fixed top-0 w-full z-30 glass-panel rounded-none border-x-0 border-t-0 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-stellar-accent/20 flex items-center justify-center border border-stellar-accent/30">
            <Zap className="w-5 h-5 text-stellar-accentLight" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight tracking-tight">Stellar Hack</h1>
            <p className="text-xs text-stellar-accentLight font-medium">Team: {profile?.team_name}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 bg-white/5 px-4 py-2 rounded-full border border-white/10">
            <Trophy className="w-4 h-4 text-yellow-400" />
            <span className="text-sm font-semibold font-mono">
              Score: {teams.find(t => t.id === profile?.id)?.score || 0}
            </span>
          </div>
          <button onClick={handleLogout} className="p-2 text-gray-400 hover:text-white transition-colors">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mt-24 px-4 pb-12 relative z-10">
        {gameState?.status === 'active' && activeQuestion
          ? renderActiveQuestion()
          : renderWaitingScreen()}

        {/* Mini Leaderboard below active area */}
        {teams.length > 0 && (
          <div className="max-w-3xl mx-auto mt-12 opacity-50 hover:opacity-100 transition-opacity duration-300">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-widest text-center mb-4">Top Teams</h3>
            <div className="flex flex-wrap justify-center gap-3">
              {teams.slice(0, 5).map((team, idx) => (
                <div key={team.id} className={cn(
                  "px-4 py-2 rounded-full text-sm font-medium border flex items-center gap-2",
                  team.id === profile?.id 
                    ? "bg-stellar-accent/20 border-stellar-accent/50 text-white" 
                    : "bg-white/5 border-white/10 text-gray-400"
                )}>
                  <span>{idx + 1}. {team.name}</span>
                  <span className="font-mono text-stellar-accentLight">{team.score}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
