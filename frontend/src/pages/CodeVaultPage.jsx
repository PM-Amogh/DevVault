import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { Plus, Copy, Check, Pencil, Trash2, Code2, Search } from 'lucide-react';
import api from '../api/client';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/common/Modal';
import TagInput from '../components/common/TagInput';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';

const LANGUAGES = [
  'javascript',
  'typescript',
  'python',
  'java',
  'go',
  'rust',
  'cpp',
  'csharp',
  'html',
  'css',
  'sql',
  'json',
  'yaml',
  'shell',
];

const INITIAL_FORM = {
  title: '',
  description: '',
  language: 'javascript',
  category: 'General',
  tags: [],
  code: '// Write or paste your code snippet here\n',
};

const CodeVaultPage = () => {
  const { theme } = useTheme();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [snippets, setSnippets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [copiedId, setCopiedId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const fetchSnippets = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/snippets', {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(languageFilter !== 'all' ? { language: languageFilter } : {}),
        },
      });
      setSnippets(data.snippets);
      setSelected((prev) =>
        data.snippets.find((s) => s._id === prev?._id) || data.snippets[0] || null
      );
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch snippets');
    } finally {
      setLoading(false);
    }
  }, [search, languageFilter]);

  useEffect(() => {
    fetchSnippets();
  }, [fetchSnippets]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreateModal();
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEditModal = (snippet) => {
    setEditingId(snippet._id);
    setForm({
      title: snippet.title,
      description: snippet.description || '',
      language: snippet.language,
      category: snippet.category || 'General',
      tags: snippet.tags || [],
      code: snippet.code,
    });
    setModalOpen(true);
  };

  const handleSelectSnippet = async (snippet) => {
    setSelected(snippet);
    try {
      await api.get(`/snippets/${snippet._id}`);
    } catch {
      // non-blocking access log
    }
  };

  const handleCopy = async (snippet) => {
    try {
      await navigator.clipboard.writeText(snippet.code);
      setCopiedId(snippet._id);
      showToast('Code copied to clipboard', 'success');
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      showToast('Failed to copy code', 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.code.trim()) {
      showToast('Title and code are required', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const { data } = await api.put(`/snippets/${editingId}`, form);
        setSnippets((prev) => prev.map((s) => (s._id === editingId ? data.snippet : s)));
        setSelected(data.snippet);
        showToast('Snippet updated', 'success');
      } else {
        const { data } = await api.post('/snippets', form);
        setSnippets((prev) => [data.snippet, ...prev]);
        setSelected(data.snippet);
        showToast('Snippet created', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save snippet', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (snippet) => {
    if (!window.confirm(`Delete snippet "${snippet.title}"?`)) return;
    try {
      await api.delete(`/snippets/${snippet._id}`);
      const remaining = snippets.filter((s) => s._id !== snippet._id);
      setSnippets(remaining);
      if (selected?._id === snippet._id) {
        setSelected(remaining[0] || null);
      }
      showToast('Snippet deleted', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete snippet', 'error');
    }
  };

  const monacoTheme = theme === 'light' ? 'light' : 'vs-dark';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Code Vault</h1>
          <p className="page-subtitle">Store, organize, and copy reusable code snippets</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} /> New Snippet
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: 11, top: 11, color: 'var(--text-muted)' }}
          />
          <input
            type="search"
            className="input"
            style={{ paddingLeft: 34 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search snippets by title, description, or tag..."
          />
        </div>
        <select
          className="select"
          style={{ width: 180 }}
          value={languageFilter}
          onChange={(e) => setLanguageFilter(e.target.value)}
        >
          <option value="all">All Languages</option>
          {LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>
              {lang.toUpperCase()}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <LoadingSpinner label="Loading snippets..." />
      ) : snippets.length === 0 ? (
        <EmptyState
          icon={Code2}
          title="No snippets found"
          description="Save your first reusable function, hook, or configuration snippet."
          action={
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={16} /> Create Snippet
            </button>
          }
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(260px, 340px) 1fr',
            gap: 16,
            alignItems: 'start',
          }}
        >
          {/* Snippet list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {snippets.map((snippet) => {
              const active = selected?._id === snippet._id;
              return (
                <div
                  key={snippet._id}
                  className="card card-interactive"
                  onClick={() => handleSelectSnippet(snippet)}
                  style={{
                    cursor: 'pointer',
                    padding: 14,
                    borderColor: active ? 'var(--accent-purple)' : undefined,
                    background: active ? 'var(--bg-tertiary)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{snippet.title}</div>
                    <span className="badge badge-blue mono">{snippet.language}</span>
                  </div>
                  {snippet.description && (
                    <p
                      style={{
                        fontSize: 12.5,
                        color: 'var(--text-secondary)',
                        marginTop: 6,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {snippet.description}
                    </p>
                  )}
                  {snippet.tags?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
                      {snippet.tags.map((t) => (
                        <span key={t} className="badge">
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Snippet preview */}
          {selected && (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div
                style={{
                  padding: '16px 18px',
                  borderBottom: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <h2 style={{ fontSize: 17, fontWeight: 600 }}>{selected.title}</h2>
                    <span className="badge badge-blue mono">{selected.language}</span>
                    <span className="badge">{selected.category}</span>
                  </div>
                  {selected.description && (
                    <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>
                      {selected.description}
                    </p>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleCopy(selected)}
                  >
                    {copiedId === selected._id ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedId === selected._id ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openEditModal(selected)}
                  >
                    <Pencil size={14} /> Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(selected)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div style={{ height: 420 }}>
                <Editor
                  height="100%"
                  language={selected.language}
                  value={selected.code}
                  theme={monacoTheme}
                  options={{
                    readOnly: true,
                    minimap: { enabled: false },
                    fontSize: 13,
                    fontFamily: 'JetBrains Mono, monospace',
                    scrollBeyondLastLine: false,
                    padding: { top: 14 },
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Snippet' : 'New Snippet'}
        maxWidth={820}
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field-group">
            <label className="field-label">Title</label>
            <input
              className="input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Express Async Error Wrapper"
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Language</label>
              <select
                className="select"
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Category</label>
              <input
                className="input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g., Backend, React, Utilities"
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Description</label>
            <input
              className="input"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Brief summary of what this snippet does"
            />
          </div>

          <div className="field-group">
            <label className="field-label">Tags</label>
            <TagInput
              tags={form.tags}
              onChange={(tags) => setForm({ ...form, tags })}
            />
          </div>

          <div className="field-group">
            <label className="field-label">Code</label>
            <div
              style={{
                height: 280,
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
                overflow: 'hidden',
              }}
            >
              <Editor
                height="100%"
                language={form.language}
                value={form.code}
                theme={monacoTheme}
                onChange={(val) => setForm({ ...form, code: val || '' })}
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  fontFamily: 'JetBrains Mono, monospace',
                  scrollBeyondLastLine: false,
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Snippet'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default CodeVaultPage;
