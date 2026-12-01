import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, FolderKanban, Code2, BookOpen, Webhook, X } from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import Modal from '../components/common/Modal';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';

const COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];

const INITIAL_FORM = {
  name: '',
  description: '',
  color: '#8b5cf6',
};

const CollectionsPage = () => {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [collections, setCollections] = useState([]);
  const [activeCollection, setActiveCollection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  // Add resource modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [resourceType, setResourceType] = useState('snippet');
  const [availableResources, setAvailableResources] = useState([]);
  const [selectedResourceId, setSelectedResourceId] = useState('');

  const fetchCollections = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/collections');
      setCollections(data.collections);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load collections');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCollections();
  }, [fetchCollections]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreateModal();
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const loadCollectionDetail = async (id) => {
    try {
      const { data } = await api.get(`/collections/${id}`);
      setActiveCollection(data.collection);
      setCollections((prev) => prev.map((c) => (c._id === id ? data.collection : c)));
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to open collection', 'error');
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEditModal = (col) => {
    setEditingId(col._id);
    setForm({
      name: col.name,
      description: col.description || '',
      color: col.color || '#8b5cf6',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Collection name is required', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const { data } = await api.put(`/collections/${editingId}`, form);
        setCollections((prev) => prev.map((c) => (c._id === editingId ? data.collection : c)));
        if (activeCollection?._id === editingId) {
          loadCollectionDetail(editingId);
        }
        showToast('Collection updated', 'success');
      } else {
        const { data } = await api.post('/collections', form);
        setCollections((prev) => [data.collection, ...prev]);
        showToast('Collection created', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save collection', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (col) => {
    if (!window.confirm(`Delete collection "${col.name}"?`)) return;
    try {
      await api.delete(`/collections/${col._id}`);
      setCollections((prev) => prev.filter((c) => c._id !== col._id));
      if (activeCollection?._id === col._id) {
        setActiveCollection(null);
      }
      showToast('Collection deleted', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete collection', 'error');
    }
  };

  const openAddResourceModal = async (type = 'snippet') => {
    setResourceType(type);
    setAddModalOpen(true);
    await loadAvailableResources(type);
  };

  const loadAvailableResources = async (type) => {
    try {
      const endpoint = type === 'snippet' ? '/snippets' : type === 'note' ? '/notes' : '/apis';
      const { data } = await api.get(endpoint);
      const list = data.snippets || data.notes || data.apis || [];
      setAvailableResources(list);
      setSelectedResourceId(list[0]?._id || '');
    } catch {
      setAvailableResources([]);
    }
  };

  const handleAddResource = async (e) => {
    e.preventDefault();
    if (!selectedResourceId || !activeCollection) return;
    try {
      const { data } = await api.post(`/collections/${activeCollection._id}/resources`, {
        resourceType,
        resourceId: selectedResourceId,
      });
      setActiveCollection(data.collection);
      setCollections((prev) =>
        prev.map((c) => (c._id === data.collection._id ? data.collection : c))
      );
      setAddModalOpen(false);
      showToast('Resource added to collection', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add resource', 'error');
    }
  };

  const handleRemoveResource = async (type, resourceId) => {
    if (!activeCollection) return;
    try {
      const { data } = await api.delete(
        `/collections/${activeCollection._id}/resources/${type}/${resourceId}`
      );
      setActiveCollection(data.collection);
      setCollections((prev) =>
        prev.map((c) => (c._id === data.collection._id ? data.collection : c))
      );
      showToast('Resource removed from collection', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove resource', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Collections</h1>
          <p className="page-subtitle">Group snippets, notes, and APIs by project or topic</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} /> New Collection
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <LoadingSpinner label="Loading collections..." />
      ) : collections.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No collections yet"
          description="Create a collection to bundle related snippets, notes, and API references."
          action={
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={16} /> Create Collection
            </button>
          }
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
            gap: 14,
          }}
        >
          {collections.map((col) => {
            const isSelected = activeCollection?._id === col._id;
            return (
              <div
                key={col._id}
                className="card card-interactive"
                onClick={() => loadCollectionDetail(col._id)}
                style={{
                  cursor: 'pointer',
                  borderColor: isSelected ? 'var(--accent-purple)' : undefined,
                  borderTop: `3px solid ${col.color || '#8b5cf6'}`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 600 }}>{col.name}</h3>
                  <div style={{ display: 'flex', gap: 4 }} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => openEditModal(col)}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDelete(col)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                {col.description && (
                  <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 6 }}>
                    {col.description}
                  </p>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                  <span className="badge badge-purple">{col.counts?.total || 0} total</span>
                  <span className="badge">{col.counts?.snippets || 0} snippets</span>
                  <span className="badge">{col.counts?.notes || 0} notes</span>
                  <span className="badge">{col.counts?.apiReferences || 0} APIs</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeCollection && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              paddingBottom: 12,
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>{activeCollection.name}</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                {activeCollection.description || 'Manage resources in this collection'}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => openAddResourceModal('snippet')}
            >
              <Plus size={14} /> Add Resource
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: 14,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Code2 size={15} style={{ color: 'var(--accent-purple)' }} />
                <span className="field-label">
                  Snippets ({activeCollection.snippets?.length || 0})
                </span>
              </div>
              {activeCollection.snippets?.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>No snippets added.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {activeCollection.snippets.map((s) => (
                    <div
                      key={s._id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 10px',
                        background: 'var(--bg-primary)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <span style={{ fontSize: 13 }}>{s.title}</span>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => handleRemoveResource('snippet', s._id)}
                        title="Remove from collection"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <BookOpen size={15} style={{ color: 'var(--accent-blue)' }} />
                <span className="field-label">Notes ({activeCollection.notes?.length || 0})</span>
              </div>
              {activeCollection.notes?.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>No notes added.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {activeCollection.notes.map((n) => (
                    <div
                      key={n._id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 10px',
                        background: 'var(--bg-primary)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <span style={{ fontSize: 13 }}>{n.title}</span>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => handleRemoveResource('note', n._id)}
                        title="Remove from collection"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Webhook size={15} style={{ color: 'var(--success)' }} />
                <span className="field-label">
                  API References ({activeCollection.apiReferences?.length || 0})
                </span>
              </div>
              {activeCollection.apiReferences?.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>No APIs added.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {activeCollection.apiReferences.map((a) => (
                    <div
                      key={a._id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 10px',
                        background: 'var(--bg-primary)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <span style={{ fontSize: 13 }}>
                        <span className="mono" style={{ marginRight: 6, fontSize: 11 }}>
                          {a.method}
                        </span>
                        {a.name}
                      </span>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => handleRemoveResource('api', a._id)}
                        title="Remove from collection"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Collection' : 'New Collection'}
        maxWidth={480}
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field-group">
            <label className="field-label">Name</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Auth Microservice"
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label">Description</label>
            <textarea
              className="textarea"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What belongs in this collection?"
            />
          </div>
          <div className="field-group">
            <label className="field-label">Accent Color</label>
            <div style={{ display: 'flex', gap: 10 }}>
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: c,
                    border: form.color === c ? '3px solid #fff' : '2px solid transparent',
                  }}
                />
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Collection'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Resource to Collection"
        maxWidth={480}
      >
        <form onSubmit={handleAddResource} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field-group">
            <label className="field-label">Resource Type</label>
            <select
              className="select"
              value={resourceType}
              onChange={(e) => {
                setResourceType(e.target.value);
                loadAvailableResources(e.target.value);
              }}
            >
              <option value="snippet">Code Snippet</option>
              <option value="note">Technical Note</option>
              <option value="api">API Reference</option>
            </select>
          </div>

          <div className="field-group">
            <label className="field-label">Select Resource</label>
            <select
              className="select"
              value={selectedResourceId}
              onChange={(e) => setSelectedResourceId(e.target.value)}
              disabled={availableResources.length === 0}
            >
              {availableResources.length === 0 ? (
                <option value="">No resources available</option>
              ) : (
                availableResources.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.title || r.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setAddModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!selectedResourceId}
            >
              Add to Collection
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default CollectionsPage;
