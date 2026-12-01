import { X, LogOut } from 'lucide-react';
import { SidebarNavContent } from './Sidebar';
import { useAuth } from '../../context/AuthContext';

const MobileNav = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  if (!isOpen) return null;

  return (
    <div className="mobile-drawer-backdrop" onClick={onClose}>
      <div className="mobile-drawer" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            padding: '10px 12px 0',
          }}
        >
          <button type="button" className="btn-ghost" onClick={onClose} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <SidebarNavContent onNavigate={onClose} />

        <div className="sidebar-footer">
          <span style={{ fontSize: 13, fontWeight: 500 }}>{user?.name}</span>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              onClose();
              logout();
            }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default MobileNav;
