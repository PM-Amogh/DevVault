import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Code2,
  BookOpen,
  Webhook,
  FolderKanban,
  Search,
  Settings,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/snippets', label: 'Code Vault', icon: Code2 },
  { to: '/notes', label: 'Knowledge Base', icon: BookOpen },
  { to: '/apis', label: 'API Library', icon: Webhook },
  { to: '/collections', label: 'Collections', icon: FolderKanban },
  { to: '/search', label: 'Global Search', icon: Search },
];

export const SidebarNavContent = ({ onNavigate }) => (
  <>
    <div className="sidebar-brand">
      <div className="brand-mark">{'{}'}</div>
      <div>
        <div className="brand-text">DevVault</div>
      </div>
    </div>

    <nav className="sidebar-nav" aria-label="Main navigation">
      <div className="nav-section-label">Workspace</div>
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        >
          <Icon size={17} />
          <span>{label}</span>
        </NavLink>
      ))}

      <div className="nav-section-label" style={{ marginTop: 10 }}>
        Account
      </div>
      <NavLink
        to="/settings"
        onClick={onNavigate}
        className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
      >
        <Settings size={17} />
        <span>Settings</span>
      </NavLink>
    </nav>
  </>
);

const Sidebar = () => {
  const { user, logout } = useAuth();

  return (
    <aside className="sidebar">
      <SidebarNavContent />
      <div className="sidebar-footer">
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontWeight: 600,
              fontSize: 13,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {user?.name}
          </div>
          <div
            style={{
              fontSize: 11.5,
              color: 'var(--text-muted)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {user?.email}
          </div>
        </div>
        <button
          type="button"
          className="btn-ghost"
          onClick={logout}
          title="Log out"
          aria-label="Log out"
        >
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
