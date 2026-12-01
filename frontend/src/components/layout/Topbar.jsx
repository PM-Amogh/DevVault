import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Search, Plus } from 'lucide-react';

const Topbar = ({ onOpenMobileNav }) => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <header className="topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
        <button
          type="button"
          className="btn-ghost mobile-menu-btn"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>

        <form onSubmit={handleSearch} className="topbar-search">
          <Search size={15} />
          <input
            type="search"
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search snippets, notes, APIs, tags..."
            aria-label="Global search"
          />
        </form>
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => navigate('/snippets?new=1')}
        >
          <Plus size={15} />
          <span>New Snippet</span>
        </button>
      </div>
    </header>
  );
};

export default Topbar;
