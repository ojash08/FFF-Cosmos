import { useGameState } from '../../hooks/useGameState';
import { useSubmissions } from '../../hooks/useSubmissions';
import { Activity, CheckCircle2, XCircle } from 'lucide-react';

export default function LiveResponses() {
  const { gameState, activeQuestion } = useGameState();
  
  // If there's an active question in the game state, use its ID.
  const questionId = gameState?.current_question_id || null;
  const { submissions, loading } = useSubmissions(questionId);

  if (!questionId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center animate-fade-in">
        <Activity className="w-16 h-16 text-gray-600 mb-4" />
        <h2 className="text-2xl font-bold text-gray-300">No Active Question</h2>
        <p className="text-gray-500 mt-2">Unlock a question from the Questions Manager to see live responses.</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <span className="relative flex h-3 w-3">
            {gameState?.status === 'active' && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-stellar-teal opacity-75"></span>
            )}
            <span className={`relative inline-flex rounded-full h-3 w-3 ${gameState?.status === 'active' ? 'bg-stellar-teal' : 'bg-gray-500'}`}></span>
          </span>
          Live Responses
        </h1>
      </div>

      <div className="glass-panel-glow p-6 border-stellar-accent/30 bg-stellar-accent/5">
        <h2 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-2">Current Question</h2>
        <p className="text-xl font-medium">{activeQuestion?.question_text || 'Loading...'}</p>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold border-b border-white/10 pb-2">Submissions Feed</h3>
        
        {loading ? (
          <div className="text-center py-8 text-gray-400">Loading...</div>
        ) : submissions.length === 0 ? (
          <div className="glass-panel p-12 text-center text-gray-500">
             Waiting for responses...
          </div>
        ) : (
          <div className="grid gap-3">
            {submissions.map((sub, idx) => (
              <div 
                key={sub.id} 
                className="glass-panel p-4 flex items-center justify-between animate-slide-up"
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                <div className="flex items-center gap-4">
                  <span className="text-gray-500 font-mono text-sm w-6">#{idx + 1}</span>
                  <div>
                    <h4 className="font-medium flex items-center gap-2">
                      {sub.teams?.name}
                      {sub.is_correct ? (
                        <CheckCircle2 className="w-4 h-4 text-stellar-teal" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-400" />
                      )}
                    </h4>
                    <p className="text-sm text-gray-400 font-mono mt-1">"{sub.submitted_answer}"</p>
                  </div>
                </div>
                
                <div className="text-right">
                  {sub.points_awarded > 0 ? (
                    <span className="inline-block px-3 py-1 rounded-full bg-stellar-teal/20 text-stellar-teal border border-stellar-teal/30 font-bold text-sm">
                      +{sub.points_awarded} pts
                    </span>
                  ) : (
                    <span className="text-gray-500 text-sm font-medium">0 pts</span>
                  )}
                  <p className="text-xs text-gray-500 mt-1 font-mono">
                    {new Date(sub.submitted_at).toLocaleTimeString()} .{new Date(sub.submitted_at).getMilliseconds().toString().padStart(3, '0')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
