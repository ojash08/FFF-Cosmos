import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { LayoutDashboard, HelpCircle, Users, Activity, Trophy, LogOut } from 'lucide-react';
import { cn } from '../../lib/utils';

export default function AdminLayout() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  const navItems = [
    { to: '/admin', end: true, icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/admin/questions', end: false, icon: HelpCircle, label: 'Questions' },
    { to: '/admin/teams', end: false, icon: Users, label: 'Teams' },
    { to: '/admin/live', end: false, icon: Activity, label: 'Live View' },
    { to: '/admin/leaderboard', end: false, icon: Trophy, label: 'Leaderboard' },
  ];

  return (
    <div className="flex min-h-screen bg-stellar-dark">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/10 bg-white/5 backdrop-blur-xl flex flex-col fixed inset-y-0 left-0 z-20">
        <div className="p-6">
          <h1 className="text-xl font-bold bg-gradient-to-r from-stellar-accentLight to-fuchsia-400 bg-clip-text text-transparent flex items-center gap-2">
            <Activity className="w-5 h-5 text-stellar-accentLight" />
            Stellar Hack
          </h1>
          <p className="text-xs text-gray-400 font-medium tracking-wide mt-1 uppercase">Admin Panel</p>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                isActive 
                  ? "bg-stellar-accent/20 text-stellar-accentLight border border-stellar-accent/30" 
                  : "text-gray-400 hover:bg-white/5 hover:text-gray-200 border border-transparent"
              )}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:bg-white/5 hover:text-red-400 transition-all duration-200 w-full"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8">
        <div className="max-w-6xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
