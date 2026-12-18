import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3, Bell, ChevronDown, CircleHelp, LayoutDashboard, LockKeyhole, LogOut, Menu, Moon,
  ReceiptText, Search, Settings, Sun, Target, TrendingUp, Upload, UserRound, X
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { getInsights } from '../../api/analyticsApi';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ReceiptText },
  { to: '/budgets', label: 'Budgets', icon: Target },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/insights', label: 'Spending Insights', icon: TrendingUp },
  { to: '/import', label: 'CSV Import', icon: Upload },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings }
];

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [theme, setTheme] = useState(() => localStorage.getItem('spendwise-theme') || 'light');
  const [notifications, setNotifications] = useState(null);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState('');
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const profileRef = useRef(null);
  const searchRef = useRef(null);
  const notificationRef = useRef(null);
  const initials = user?.name?.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'SW';

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('spendwise-theme', theme);
  }, [theme]);

  useEffect(() => {
    const handlePointerDown = event => {
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false);
      if (searchRef.current && !searchRef.current.contains(event.target)) setSearchOpen(false);
      if (notificationRef.current && !notificationRef.current.contains(event.target)) setNotificationOpen(false);
    };
    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        setProfileOpen(false);
        setSearchOpen(false);
        setNotificationOpen(false);
        setSidebarOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const toggleNotifications = async () => {
    const opening = !notificationOpen;
    setNotificationOpen(opening);
    setProfileOpen(false);
    setSearchOpen(false);
    if (!opening) return;
    setNotificationLoading(true);
    setNotificationError('');
    try {
      const response = await getInsights();
      setNotifications([...(response.data.alerts || []), ...(response.data.unusual || [])]);
    } catch (error) {
      setNotificationError(error.message || 'Notifications could not be loaded.');
    } finally {
      setNotificationLoading(false);
    }
  };

  const logout = async () => {
    setLogoutLoading(true);
    setLogoutError('');
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch (error) {
      const message = error.message || 'Sign out could not reach the server.';
      setLogoutError(message);
      navigate('/login', { replace: true, state: { logoutError: message } });
    } finally {
      setLogoutLoading(false);
    }
  };

  const submitSearch = event => {
    event.preventDefault();
    const query = search.trim();
    if (!query) return;
    navigate(`/transactions?search=${encodeURIComponent(query)}`);
    setSearchOpen(false);
    setSearch('');
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <Link className="brand-link" to="/" aria-label="SpendWise dashboard" onClick={() => setSidebarOpen(false)}>
            <span className="brand-mark">S</span><span>SpendWise</span>
          </Link>
          <button className="icon-button sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close navigation">
            <X size={18}/>
          </button>
        </div>
        <nav className="side-nav" aria-label="Main navigation">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setSidebarOpen(false)} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Icon size={18}/><span>{label}</span>
            </NavLink>
          ))}
          <NavLink to="/help" onClick={() => setSidebarOpen(false)} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <CircleHelp size={18}/><span>Help &amp; Support</span>
          </NavLink>
        </nav>
        <div className="sidebar-account">
          <div className="profile-card">
            <div className="avatar">{initials}</div>
            <div><strong>{user?.name}</strong><small>{user?.email}</small></div>
            <button className="icon-button logout-button" onClick={logout} disabled={logoutLoading} aria-label="Sign out" title="Sign out">
              <LogOut size={16}/>
            </button>
          </div>
          {logoutError && <p className="logout-error" role="alert">{logoutError}</p>}
        </div>
      </aside>
      {sidebarOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <div className="workspace">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation" aria-expanded={sidebarOpen}>
            <Menu size={20}/>
          </button>
          <Link className="topbar-title" to="/">Personal Finance</Link>
          <div className="topbar-actions">
            <div className="header-control" ref={searchRef}>
              <button className="icon-button" aria-label="Search transactions" aria-expanded={searchOpen} onClick={() => {
                setSearchOpen(value => !value);
                setProfileOpen(false);
                setNotificationOpen(false);
              }}>
                <Search size={19}/>
              </button>
              {searchOpen && <form className="header-popover search-popover" role="search" onSubmit={submitSearch}>
                <label htmlFor="global-search">Search transactions</label>
                <div className="search-box"><Search size={16}/><input id="global-search" autoFocus value={search} onChange={event => setSearch(event.target.value)} placeholder="Title, category, or note"/></div>
                <button className="primary-button" type="submit" disabled={!search.trim()}>Search</button>
              </form>}
            </div>
            <div className="header-control" ref={notificationRef}>
              <button className="icon-button" aria-label="Notifications" aria-expanded={notificationOpen} onClick={toggleNotifications}>
                <Bell size={19}/>
              </button>
              {notificationOpen && <section className="header-popover notification-popover" aria-label="Notifications">
                <h2>Notifications</h2>
                {notificationLoading ? <p role="status">Checking your account…</p>
                  : notificationError ? <p className="popover-error" role="alert">{notificationError}</p>
                    : notifications?.length ? notifications.slice(0, 5).map((item, index) => <p className="notification-item" key={`${item.type}-${item.category}-${index}`}><strong>{item.category}</strong>{item.message}</p>)
                      : <p>You’re all caught up. Budget alerts and spending changes will appear here.</p>}
              </section>}
            </div>
            <div className="header-control profile-control" ref={profileRef}>
              <button className="profile-trigger" aria-label="Open profile menu" aria-expanded={profileOpen} onClick={() => {
                setProfileOpen(value => !value);
                setSearchOpen(false);
                setNotificationOpen(false);
              }}>
                <span className="top-avatar">{initials}</span><ChevronDown size={14}/>
              </button>
              {profileOpen && <section className="header-popover profile-popover" aria-label="Account menu">
                <div className="popover-account"><span className="top-avatar">{initials}</span><div><strong>{user?.name}</strong><small>{user?.email}</small></div></div>
                <Link to="/settings#profile" onClick={() => setProfileOpen(false)}><UserRound size={16}/>Profile</Link>
                <Link to="/settings" onClick={() => setProfileOpen(false)}><Settings size={16}/>Account Settings</Link>
                <Link to="/settings#security" onClick={() => setProfileOpen(false)}><LockKeyhole size={16}/>Change Password</Link>
                <button className="theme-menu-item" aria-pressed={theme === 'dark'} onClick={() => setTheme(value => value === 'dark' ? 'light' : 'dark')}>
                  {theme === 'dark' ? <Sun size={16}/> : <Moon size={16}/>}Appearance / Theme<span>{theme === 'dark' ? 'Dark' : 'Light'}</span>
                </button>
                <Link to="/help" onClick={() => setProfileOpen(false)}><CircleHelp size={16}/>Help &amp; Support</Link>
                <button className="logout-menu-item" onClick={logout} disabled={logoutLoading}><LogOut size={16}/>{logoutLoading ? 'Signing out…' : 'Logout'}</button>
                {logoutError && <p className="popover-error" role="alert">{logoutError}</p>}
              </section>}
            </div>
          </div>
        </header>
        <main className="main-content"><Outlet /></main>
      </div>
    </div>
  );
}
