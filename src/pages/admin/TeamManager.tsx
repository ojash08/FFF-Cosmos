import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Profile } from '../../types';
import { useToast } from '../../components/ui/Toast';
import { Modal } from '../../components/ui/Modal';
import { Plus, Trash2 } from 'lucide-react';

export default function TeamManager() {
  const [teams, setTeams] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { addToast } = useToast();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    team_name: '',
  });

  const fetchTeams = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'participant');

      if (error) throw error;
      setTeams(data || []);
    } catch (error: any) {
      addToast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, []);

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // 1. Create the user in Auth
      const { error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            team_name: formData.team_name,
          }
        }
      });

      if (authError) throw authError;

      // Note: The database trigger `handle_new_user` handles creating the profile and team entries.

      addToast('Team created successfully', 'success');
      setIsModalOpen(false);
      setFormData({ email: '', password: '', team_name: '' });
      fetchTeams();
    } catch (error: any) {
      addToast(error.message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    // Note: Due to foreign key constraints and deleting users from Auth usually requiring a service role,
    // this might fail on client. For hackathons, deleting from Auth directly via Supabase Dashboard is recommended.
    // If we only delete the profile, it cascades to team/submissions but the auth user remains.
    if (!window.confirm('Are you sure? This will delete their profile and all submissions. Note: to fully delete auth credentials, use the Supabase Dashboard.')) return;
    
    try {
      const { error } = await supabase.from('profiles').delete().eq('id', id);
      if (error) throw error;
      addToast('Team profile deleted', 'success');
      fetchTeams();
    } catch (error: any) {
      addToast(error.message, 'error');
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Teams Manager</h1>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Team
        </button>
      </div>

      <div className="glass-panel overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-white/5 border-b border-white/10 text-gray-400 text-sm">
            <tr>
              <th className="px-6 py-4 font-medium">Team Name</th>
              <th className="px-6 py-4 font-medium">Email</th>
              <th className="px-6 py-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {teams.map((team) => (
              <tr key={team.id} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 font-medium">{team.team_name || 'Unnamed'}</td>
                <td className="px-6 py-4 text-gray-400 font-mono text-sm">{team.email}</td>
                <td className="px-6 py-4 text-right">
                  <button onClick={() => handleDelete(team.id)} className="p-2 bg-red-500/10 rounded-xl hover:bg-red-500/20 text-red-400 inline-flex">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {!loading && teams.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            No teams registered yet.
          </div>
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Register New Team"
      >
        <form onSubmit={handleCreateTeam} className="space-y-4">
          <div>
            <label className="input-label">Team Name</label>
            <input
              type="text"
              required
              className="input-field"
              value={formData.team_name}
              onChange={(e) => setFormData({ ...formData, team_name: e.target.value })}
            />
          </div>
          <div>
            <label className="input-label">Login Email</label>
            <input
              type="email"
              required
              className="input-field"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
          <div>
            <label className="input-label">Password</label>
            <input
              type="password"
              required
              minLength={6}
              className="input-field"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            />
          </div>
          
          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Register Team
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
