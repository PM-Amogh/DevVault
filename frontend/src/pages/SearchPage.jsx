import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, Code2, BookOpen, Webhook } from 'lucide-react';
import api from '../api/client';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState({ snippets: [], notes: [], apis: [] });
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const q = initialQuery.trim();
    if (!q) {
      setResults({ snippets: [], notes: [], apis: [] });
      setTotal(0);
      return;
    }

    const runSearch = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/search', { params: { q } });
        setResults(data.results);
        setTotal(data.total);
      } catch (err) {
        setError(err.response?.data?.message || 'Search failed');
      } finally {
        setLoading(false);
      }
    };
    runSearch();
  }, [initialQuery]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSearchParams(query.trim() ? { q: query.trim() } : {});
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Global Search</h1>
          <p className="page-subtitle">
            Search across snippets, technical notes, and API references
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 10 }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-muted)' }}
          />
          <input
            type="search"
            className="input"
            style={{ paddingLeft: 38 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, description, language, or tag..."
            autoFocus
          />
        </div>
        <button type="submit" className="btn btn-primary">
          Search
        </button>
      </form>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <LoadingSpinner label="Searching your DevVault..." />
      ) : !initialQuery.trim() ? (
        <EmptyState
          icon={Search}
          title="Search your workspace"
          description="Enter a keyword or tag above to find matching snippets, notes, and API endpoints."
        />
      ) : total === 0 ? (
        <EmptyState
          icon={Search}
          title={`No results for "${initialQuery}"`}
          description="Try a different keyword, tag, or programming language."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Found <strong>{total}</strong> matching resource{total === 1 ? '' : 's'}
          </div>

          {results.snippets.length > 0 && (
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Code2 size={16} style={{ color: 'var(--accent-purple)' }} />
                <h2 style={{ fontSize: 15, fontWeight: 600 }}>
                  Code Snippets ({results.snippets.length})
                </h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {results.snippets.map((s) => (
                  <div
                    key={s._id}
                    onClick={() => navigate('/snippets')}
                    style={{
                      padding: '10px 12px',
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{s.title}</div>
                      {s.description && (
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {s.description}
                        </div>
                      )}
                    </div>
                    <span className="badge badge-blue mono">{s.language}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {results.notes.length > 0 && (
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <BookOpen size={16} style={{ color: 'var(--accent-blue)' }} />
                <h2 style={{ fontSize: 15, fontWeight: 600 }}>
                  Technical Notes ({results.notes.length})
                </h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {results.notes.map((n) => (
                  <div
                    key={n._id}
                    onClick={() => navigate('/notes')}
                    style={{
                      padding: '10px 12px',
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{n.title}</div>
                    <span className="badge badge-purple">{n.category}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {results.apis.length > 0 && (
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Webhook size={16} style={{ color: 'var(--success)' }} />
                <h2 style={{ fontSize: 15, fontWeight: 600 }}>
                  API References ({results.apis.length})
                </h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {results.apis.map((a) => (
                  <div
                    key={a._id}
                    onClick={() => navigate('/apis')}
                    style={{
                      padding: '10px 12px',
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{a.name}</div>
                      <div className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {a.baseUrl}
                        {a.endpoint}
                      </div>
                    </div>
                    <span className="badge badge-green mono">{a.method}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchPage;
