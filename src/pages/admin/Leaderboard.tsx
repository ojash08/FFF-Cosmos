import { useLeaderboard } from '../../hooks/useLeaderboard';
import { Trophy, Download } from 'lucide-react';

export default function Leaderboard() {
  const { teams, loading } = useLeaderboard();

  const handleExport = () => {
    const csvContent = [
      ['Rank', 'Team Name', 'Score'],
      ...teams.map((team, idx) => [idx + 1, team.name, team.score])
    ].map(e => e.join(",")).join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `fff_leaderboard_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getRankIcon = (rank: number) => {
    if (rank === 0) return <span className="text-2xl">🥇</span>;
    if (rank === 1) return <span className="text-2xl">🥈</span>;
    if (rank === 2) return <span className="text-2xl">🥉</span>;
    return <span className="text-gray-500 font-mono text-lg">#{rank + 1}</span>;
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <Trophy className="w-6 h-6 text-yellow-400" />
          Leaderboard
        </h1>
        <button onClick={handleExport} className="btn-secondary">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="glass-panel overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-gray-400">Loading leaderboard...</div>
        ) : teams.length === 0 ? (
          <div className="text-center py-12 text-gray-400">No teams registered yet.</div>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-white/5 border-b border-white/10 text-gray-400 text-sm">
              <tr>
                <th className="px-6 py-4 font-medium w-24 text-center">Rank</th>
                <th className="px-6 py-4 font-medium">Team</th>
                <th className="px-6 py-4 font-medium text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {teams.map((team, idx) => (
                <tr 
                  key={team.id} 
                  className={`transition-colors ${idx < 3 ? 'bg-white/[0.02]' : 'hover:bg-white/5'}`}
                >
                  <td className="px-6 py-4 text-center">
                    {getRankIcon(idx)}
                  </td>
                  <td className="px-6 py-4 font-medium text-lg">
                    {team.name}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className={`font-mono text-xl font-bold ${idx === 0 ? 'text-yellow-400' : 'text-stellar-accentLight'}`}>
                      {team.score}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
