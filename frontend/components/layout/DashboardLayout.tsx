import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  UploadCloud, 
  Settings, 
  LogOut, 
  Menu, 
  X, 
  Search, 
  Bell, 
  Home,
  Hexagon,
  Activity
} from 'lucide-react';
import { useAuth } from '../../AuthContext';
import { supabase } from '../../supabase';

// Memoized NavItem to prevent unnecessary re-renders
const NavItem = React.memo(({ item, isActive, onClick }: { item: any, isActive: boolean, onClick: () => void }) => (
  <NavLink
    to={item.path}
    onClick={onClick}
    className={`
      group relative flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300
      overflow-hidden bg-transparent
      ${isActive 
        ? 'text-cyan-400' 
        : 'text-slate-400 hover:text-slate-100'
      }
    `}
  >
    <div className={`absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-indigo-500/5 transition-opacity duration-300 ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 border border-white/5 rounded-xl'}`} />
    
    {isActive && (
      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-2/3 bg-cyan-400 rounded-r-full shadow-[0_0_10px_2px_rgba(34,211,238,0.5)]" />
    )}
    
    <div className={`relative z-10 flex items-center gap-3 transition-transform duration-300 ${isActive ? 'translate-x-1' : 'group-hover:translate-x-1'}`}>
      <div className={`${isActive ? 'drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]' : 'group-hover:text-cyan-300 transition-colors'}`}>
        {item.icon}
      </div>
      <span className="tracking-wide">{item.name}</span>
    </div>
  </NavLink>
));
NavItem.displayName = 'NavItem';

const DashboardLayout: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  
  // Profile state
  const [userProfile, setUserProfile] = useState<{ 
    firstName: string; 
    lastName: string; 
    avatarUrl: string | null 
  }>({
    firstName: '',
    lastName: '',
    avatarUrl: null,
  });

  // Load user profile data
  useEffect(() => {
    const loadUserProfile = async () => {
      if (user) {
        const { data, error } = await supabase
          .from('profiles')
          .select('first_name, last_name, avatar_url')
          .eq('id', user.id)
          .maybeSingle();
        
        if (data && !error) {
          setUserProfile({
            firstName: data.first_name || '',
            lastName: data.last_name || '',
            avatarUrl: data.avatar_url || null,
          });
        }
      }
    };
    
    loadUserProfile();
  }, [user]);

  const navItems = useMemo(() => [
    { name: 'Dashboard', path: '/dashboard', icon: <Activity size={20} /> },
    { name: 'Upload Node', path: '/dashboard/upload', icon: <UploadCloud size={20} /> },
    { name: 'System Core', path: '/dashboard/settings', icon: <Settings size={20} /> },
  ], []);

  const closeSidebar = useCallback(() => setIsSidebarOpen(false), []);
  const toggleSidebar = useCallback(() => setIsSidebarOpen(prev => !prev), []);

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  // Get display name - Show FULL NAME if available
  const userDisplayName = useMemo(() => {
    if (userProfile.firstName && userProfile.lastName) {
      return `${userProfile.firstName} ${userProfile.lastName}`.trim();
    }
    if (userProfile.firstName) {
      return userProfile.firstName;
    }
    if (user?.email) return user.email.split('@')[0];
    return 'Guest Identity';
  }, [userProfile.firstName, userProfile.lastName, user?.email]);

  // Get user initials for avatar fallback
  const userInitials = useMemo(() => {
    if (userProfile.firstName) {
      return `${userProfile.firstName[0]}${userProfile.lastName?.[0] || ''}`.toUpperCase();
    }
    if (user?.email) return user.email.substring(0, 2).toUpperCase();
    return 'U';
  }, [userProfile.firstName, userProfile.lastName, user?.email]);

  return (
    <div className="min-h-screen bg-[#05050a] text-slate-50 flex overflow-hidden selection:bg-cyan-500/30 selection:text-cyan-100 font-sans">
      
      {/* Pure CSS Cyber-Physical Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-indigo-900/20 blur-[120px] mix-blend-screen opacity-50 animate-pulse" style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-cyan-900/10 blur-[150px] mix-blend-screen opacity-50 animate-pulse" style={{ animationDuration: '12s' }} />
        
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_40%,#000_10%,transparent_100%)]" />
      </div>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`
          fixed lg:relative inset-y-0 left-0 z-50 w-72 p-4 pt-6
          transform transition-transform duration-500 cubic-bezier(0.4, 0, 0.2, 1)
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="h-full w-full flex flex-col bg-slate-900/40 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-[0_0_40px_rgba(0,0,0,0.5)] overflow-hidden relative">
          
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

          {/* Logo Section */}
          <div className="flex items-center justify-between px-6 py-6">
            <div className="flex items-center gap-3">
              <div className="relative group">
                <div className="absolute inset-0 bg-cyan-500 blur-md opacity-40 group-hover:opacity-75 transition-opacity duration-500" />
                <div className="relative w-10 h-10 rounded-xl bg-slate-950 border border-white/20 flex items-center justify-center overflow-hidden">
                  <Hexagon className="text-cyan-400" size={24} strokeWidth={1.5} />
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-cyan-500 drop-shadow-sm">
                  BlockAuth
                </span>
                <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-cyan-500/70 -mt-1">
                  Nexus Terminal
                </span>
              </div>
            </div>
            <button className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors" onClick={closeSidebar}>
              <X size={20} />
            </button>
          </div>

          <div className="w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent my-2" />

          {/* Nav Items */}
          <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto custom-scrollbar">
            {navItems.map((item) => {
              const isActive = item.path === '/dashboard' 
                ? location.pathname === '/dashboard'
                : location.pathname.startsWith(item.path);

              return (
                <NavItem 
                  key={item.path} 
                  item={item} 
                  isActive={isActive} 
                  onClick={closeSidebar} 
                />
              );
            })}
          </nav>

          {/* User Profile Section - Shows Full Name */}
          <div className="p-4 mt-auto">
            <div className="relative p-4 rounded-xl bg-slate-950/50 border border-white/5 overflow-hidden group">
               <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.2)_1px,transparent_1px)] bg-[size:4px_4px]" />
               
               <div className="relative flex items-center gap-3 z-10">
                {/* Avatar - Shows profile picture if exists */}
                <div className="relative w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-600 to-indigo-600 p-[2px]">
                  <div className="w-full h-full bg-slate-950 rounded-full flex items-center justify-center text-sm font-bold text-white overflow-hidden shadow-inner">
                    {userProfile.avatarUrl ? (
                      <img 
                        src={userProfile.avatarUrl} 
                        alt="Profile" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      userInitials
                    )}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  {/* Full Name Display */}
                  <p className="text-sm font-bold text-white truncate drop-shadow-sm">
                    {userDisplayName}
                  </p>
                  <p className="text-[11px] font-mono text-cyan-400/70 truncate flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_5px_rgba(16,185,129,0.8)]" />
                    Online Node
                  </p>
                </div>
              </div>
              
              {/* Sign Out Button Only - No Settings Button */}
              <button 
                onClick={handleLogout}
                className="relative mt-3 w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-slate-300 hover:text-white rounded-lg transition-all duration-300 overflow-hidden group/btn border border-red-500/20 hover:border-red-500/50 bg-red-500/5 hover:bg-red-500/20 shadow-[inset_0_0_15px_rgba(239,68,68,0)] hover:shadow-[inset_0_0_15px_rgba(239,68,68,0.2)]"
              >
                <LogOut size={16} className="group-hover/btn:scale-110 transition-transform text-red-400" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
          
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10 pt-4 pr-4 pb-4 pl-0 lg:pl-0 lg:pt-6 lg:pr-6 lg:pb-6">
        
        {/* Floating Header */}
        <header className="h-16 rounded-2xl bg-slate-900/40 backdrop-blur-xl border border-white/10 flex items-center justify-between px-4 lg:px-6 mb-6 shadow-[0_8px_32px_rgba(0,0,0,0.3)] w-full transition-transform">
          
          <div className="flex items-center gap-4">
            <button onClick={toggleSidebar} className="lg:hidden p-2 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white transition-colors">
              <Menu size={20} />
            </button>
            
            <button
              onClick={() => navigate('/')}
              className="hidden md:flex items-center gap-2 text-slate-300 hover:text-cyan-300 transition-all px-4 py-2 rounded-xl bg-slate-950/50 hover:bg-slate-950/80 border border-white/5 hover:border-cyan-500/30 group"
            >
              <Home size={16} className="group-hover:-translate-y-0.5 transition-transform" />
              <span className="text-sm font-semibold tracking-wide">Nexus Home</span>
            </button>

            {/* Futuristic Search */}
            <div className="hidden md:flex items-center gap-2 text-slate-400 bg-slate-950/50 px-4 py-2 rounded-xl border border-white/5 w-72 focus-within:ring-1 focus-within:ring-cyan-500/50 focus-within:border-cyan-500/50 transition-all shadow-inner group cursor-text">
              <Search size={16} className="group-focus-within:text-cyan-400 transition-colors" />
              <input 
                type="text" 
                placeholder="Query hashes, identifiers..." 
                className="bg-transparent border-none outline-none text-sm text-slate-200 placeholder-slate-500 w-full font-mono"
              />
              <div className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-white/10 text-slate-400">⌘K</div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end mr-2">
               <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500">Network Status</span>
               <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse" />
                  <span className="text-xs font-mono font-medium text-emerald-400">OPTIMAL</span>
               </div>
            </div>
            
            <div className="h-8 w-px bg-white/10 hidden md:block" />
            
            <button className="relative p-2.5 rounded-xl bg-slate-950/50 border border-white/5 text-slate-300 hover:text-white hover:border-cyan-500/30 transition-all group">
              <Bell size={18} className="group-hover:rotate-12 transition-transform" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full shadow-[0_0_8px_rgba(244,63,94,0.8)] animate-pulse border border-slate-900" />
            </button>
            
          </div>
        </header>

        {/* Content Viewer */}
        <main className="flex-1 overflow-hidden relative rounded-2xl bg-slate-900/20 backdrop-blur-lg border border-white/5 shadow-2xl flex flex-col">
           <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-cyan-500/30 rounded-tl-2xl pointer-events-none" />
           <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-cyan-500/30 rounded-tr-2xl pointer-events-none" />
           <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-cyan-500/30 rounded-bl-2xl pointer-events-none" />
           <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-cyan-500/30 rounded-br-2xl pointer-events-none" />
           
           <div className="flex-1 overflow-auto custom-scrollbar p-6 lg:p-8">
              <div className="max-w-7xl mx-auto w-full animate-fade-in-up">
                <Outlet />
              </div>
           </div>
        </main>

      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.02);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(34, 211, 238, 0.2);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(34, 211, 238, 0.5);
        }
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up {
          animation: fade-in-up 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default DashboardLayout;