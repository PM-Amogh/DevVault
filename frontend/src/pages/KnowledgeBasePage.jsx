import { useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Plus, Pencil, Trash2, BookOpen, Search, Eye, Columns } from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import Modal from '../components/common/Modal';
import TagInput from '../components/common/TagInput';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';

const INITIAL_FORM = {
  title: '',
  category: 'General',
  tags: [],
  content: '# Note Title\n\nWrite your technical notes in **Markdown**.\n\n```js\nconsole.log("Hello DevVault");\n```\n',
};

const KnowledgeBasePage = () => {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [notes, setNotes] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editorMode, setEditorMode] = useState('split'); // 'write' | 'preview' | 'split'
  const [saving, setSaving] = useState(false);

  const fetchNotes = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/notes', {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(categoryFilter !== 'all' ? { category: categoryFilter } : {}),
        },
      });
      setNotes(data.notes);
      setSelected((prev) =>
        data.notes.find((n) => n._id === prev?._id) || data.notes[0] || null
      );
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load notes');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreateModal();
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const categories = useMemo(
    () => [...new Set(notes.map((n) => n.category).filter(Boolean))],
    [notes]
  );

  const openCreateModal = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEditModal = (note) => {
    setEditingId(note._id);
    setForm({
      title: note.title,
      category: note.category || 'General',
      tags: note.tags || [],
      content: note.content,
    });
    setModalOpen(true);
  };

  const handleSelectNote = async (note) => {
    setSelected(note);
    try {
      await api.get(`/notes/${note._id}`);
    } catch {
      // non-blocking
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      showToast('Title and content are required', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const { data } = await api.put(`/notes/${editingId}`, form);
        setNotes((prev) => prev.map((n) => (n._id === editingId ? data.note : n)));
        setSelected(data.note);
        showToast('Note updated', 'success');
      } else {
        const { data } = await api.post('/notes', form);
        setNotes((prev) => [data.note, ...prev]);
        setSelected(data.note);
        showToast('Note created', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save note', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (note) => {
    if (!window.confirm(`Delete note "${note.title}"?`)) return;
    try {
      await api.delete(`/notes/${note._id}`);
      const remaining = notes.filter((n) => n._id !== note._id);
      setNotes(remaining);
      if (selected?._id === note._id) {
        setSelected(remaining[0] || null);
      }
      showToast('Note deleted', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete note', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Knowledge Base</h1>
          <p className="page-subtitle">Write, preview, and organize technical Markdown notes</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} /> New Note
        </button>
      </div>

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
            placeholder="Search notes by title, content, or tag..."
          />
        </div>
        <select
          className="select"
          style={{ width: 190 }}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <LoadingSpinner label="Loading notes..." />
      ) : notes.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No notes yet"
          description="Document architecture decisions, debugging playbooks, and learnings in Markdown."
          action={
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={16} /> Create Note
            </button>
          }
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(250px, 320px) 1fr',
            gap: 16,
            alignItems: 'start',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {notes.map((note) => {
              const active = selected?._id === note._id;
              return (
                <div
                  key={note._id}
                  className="card card-interactive"
                  onClick={() => handleSelectNote(note)}
                  style={{
                    cursor: 'pointer',
                    padding: 14,
                    borderColor: active ? 'var(--accent-purple)' : undefined,
                    background: active ? 'var(--bg-tertiary)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{note.title}</div>
                    <span className="badge badge-purple">{note.category}</span>
                  </div>
                  {note.tags?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
                      {note.tags.map((t) => (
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

          {selected && (
            <div className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 12,
                  paddingBottom: 14,
                  marginBottom: 16,
                  borderBottom: '1px solid var(--border-subtle)',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <h2 style={{ fontSize: 19, fontWeight: 700 }}>{selected.title}</h2>
                  <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                    <span className="badge badge-purple">{selected.category}</span>
                    {selected.tags?.map((t) => (
                      <span key={t} className="badge">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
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

              <div className="markdown-body">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{selected.content}</ReactMarkdown>
              </div>
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Note' : 'New Note'}
        maxWidth={920}
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Title</label>
              <input
                className="input"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., MongoDB Indexing Guide"
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label">Category</label>
              <input
                className="input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g., Databases, Architecture"
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Tags</label>
            <TagInput tags={form.tags} onChange={(tags) => setForm({ ...form, tags })} />
          </div>

          <div className="field-group">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 4,
              }}
            >
              <label className="field-label">Markdown Content</label>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${editorMode === 'write' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setEditorMode('write')}
                >
                  Write
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${editorMode === 'split' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setEditorMode('split')}
                >
                  <Columns size={13} /> Split
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${editorMode === 'preview' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setEditorMode('preview')}
                >
                  <Eye size={13} /> Preview
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: editorMode === 'split' ? '1fr 1fr' : '1fr',
                gap: 12,
              }}
            >
              {editorMode !== 'preview' && (
                <textarea
                  className="textarea mono"
                  style={{ minHeight: 300, fontSize: 13 }}
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  required
                />
              )}
              {editorMode !== 'write' && (
                <div
                  className="markdown-body"
                  style={{
                    minHeight: 300,
                    maxHeight: 360,
                    overflowY: 'auto',
                    padding: 14,
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{form.content}</ReactMarkdown>
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Note'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default KnowledgeBasePage;
