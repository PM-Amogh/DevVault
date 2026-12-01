import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Code2,
  BookOpen,
  Webhook,
  FolderKanban,
  Plus,
  Clock,
  Activity as ActivityIcon,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/common/StatCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { formatRelativeTime } from '../utils/dateFormat';

const RESOURCE_ROUTE = {
  snippet: '/snippets',
  note: '/notes',
  api: '/apis',
  collection: '/collections',
};

const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/dashboard');
        setData(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) return <LoadingSpinner label="Loading your workspace..." />;
  if (error) return <div className="alert-error">{error}</div>;

  const { counts, recentlyAccessed, recentActivity } = data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Welcome & Quick Create */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Welcome back, {user?.name}</h1>
          <p className="page-subtitle">
            Everything you learn. Everything you build. One place.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => navigate('/snippets?new=1')}
          >
            <Plus size={14} /> Snippet
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/notes?new=1')}
          >
            <Plus size={14} /> Note
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/apis?new=1')}
          >
            <Plus size={14} /> API Ref
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/collections?new=1')}
          >
            <Plus size={14} /> Collection
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 14,
        }}
      >
        <StatCard
          label="Code Snippets"
          value={counts.snippets}
          icon={Code2}
          accent="var(--accent-purple)"
          onClick={() => navigate('/snippets')}
        />
        <StatCard
          label="Technical Notes"
          value={counts.notes}
          icon={BookOpen}
          accent="var(--accent-blue)"
          onClick={() => navigate('/notes')}
        />
        <StatCard
          label="API References"
          value={counts.apis}
          icon={Webhook}
          accent="var(--success)"
          onClick={() => navigate('/apis')}
        />
        <StatCard
          label="Collections"
          value={counts.collections}
          icon={FolderKanban}
          accent="var(--warning)"
          onClick={() => navigate('/collections')}
        />
      </div>

      {/* Recently Accessed + Activity */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 16,
        }}
      >
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <Clock size={16} style={{ color: 'var(--accent-blue)' }} />
            <h2 style={{ fontSize: 15, fontWeight: 600 }}>Recently Accessed</h2>
          </div>

          {recentlyAccessed.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              No resources accessed yet. Create a snippet, note, or API reference to get started.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentlyAccessed.map((item) => (
                <div
                  key={`${item.type}-${item._id}`}
                  onClick={() => navigate(RESOURCE_ROUTE[item.type] || '/')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 13.5 }}>{item.title}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {item.type.toUpperCase()} · {item.subtitle}
                    </div>
                  </div>
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {formatRelativeTime(item.lastAccessedAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <ActivityIcon size={16} style={{ color: 'var(--accent-purple)' }} />
            <h2 style={{ fontSize: 15, fontWeight: 600 }}>Recent Activity</h2>
          </div>

          {recentActivity.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              Your workspace activity will appear here as you create and update resources.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentActivity.map((act) => (
                <div
                  key={act._id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '9px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-subtle)',
                    gap: 10,
                  }}
                >
                  <div style={{ fontSize: 13, minWidth: 0 }}>
                    <span className="badge badge-purple" style={{ marginRight: 8 }}>
                      {act.action}
                    </span>
                    <span style={{ fontWeight: 500 }}>{act.resourceTitle}</span>
                    <span style={{ color: 'var(--text-muted)', marginLeft: 6, fontSize: 12 }}>
                      ({act.resourceType})
                    </span>
                  </div>
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {formatRelativeTime(act.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
