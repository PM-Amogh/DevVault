import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, Webhook, Search, Copy, X } from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import Modal from '../components/common/Modal';
import TagInput from '../components/common/TagInput';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'];
const AUTH_TYPES = ['None', 'Bearer Token', 'API Key', 'Basic Auth', 'OAuth 2.0', 'Custom'];

const METHOD_BADGE = {
  GET: 'badge-green',
  POST: 'badge-blue',
  PUT: 'badge-amber',
  PATCH: 'badge-amber',
  DELETE: 'badge-red',
  OPTIONS: 'badge-purple',
  HEAD: 'badge-purple',
};

const INITIAL_FORM = {
  name: '',
  description: '',
  baseUrl: '',
  endpoint: '/',
  method: 'GET',
  authType: 'None',
  headers: [{ key: 'Content-Type', value: 'application/json' }],
  exampleRequest: '',
  exampleResponse: '',
  tags: [],
};

const ApiLibraryPage = () => {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [apis, setApis] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const fetchApis = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/apis', {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(methodFilter !== 'all' ? { method: methodFilter } : {}),
        },
      });
      setApis(data.apis);
      setSelected((prev) =>
        data.apis.find((a) => a._id === prev?._id) || data.apis[0] || null
      );
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load API references');
    } finally {
      setLoading(false);
    }
  }, [search, methodFilter]);

  useEffect(() => {
    fetchApis();
  }, [fetchApis]);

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

  const openEditModal = (item) => {
    setEditingId(item._id);
    setForm({
      name: item.name,
      description: item.description || '',
      baseUrl: item.baseUrl,
      endpoint: item.endpoint || '/',
      method: item.method,
      authType: item.authType,
      headers: item.headers?.length ? item.headers : [{ key: '', value: '' }],
      exampleRequest: item.exampleRequest || '',
      exampleResponse: item.exampleResponse || '',
      tags: item.tags || [],
    });
    setModalOpen(true);
  };

  const handleSelectApi = async (item) => {
    setSelected(item);
    try {
      await api.get(`/apis/${item._id}`);
    } catch {
      // non-blocking
    }
  };

  const updateHeaderRow = (idx, field, value) => {
    const next = [...form.headers];
    next[idx] = { ...next[idx], [field]: value };
    setForm({ ...form, headers: next });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.baseUrl.trim()) {
      showToast('API name and Base URL are required', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        headers: form.headers.filter((h) => h.key.trim()),
      };
      if (editingId) {
        const { data } = await api.put(`/apis/${editingId}`, payload);
        setApis((prev) => prev.map((a) => (a._id === editingId ? data.api : a)));
        setSelected(data.api);
        showToast('API reference updated', 'success');
      } else {
        const { data } = await api.post('/apis', payload);
        setApis((prev) => [data.api, ...prev]);
        setSelected(data.api);
        showToast('API reference created', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save API reference', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete API reference "${item.name}"?`)) return;
    try {
      await api.delete(`/apis/${item._id}`);
      const remaining = apis.filter((a) => a._id !== item._id);
      setApis(remaining);
      if (selected?._id === item._id) {
        setSelected(remaining[0] || null);
      }
      showToast('API reference deleted', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete API reference', 'error');
    }
  };

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} copied`, 'success');
    } catch {
      showToast('Copy failed', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">API Library</h1>
          <p className="page-subtitle">Document endpoints, headers, auth schemes, and payloads</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} /> New API Reference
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
            placeholder="Search APIs by name, URL, endpoint, or tag..."
          />
        </div>
        <select
          className="select"
          style={{ width: 160 }}
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
        >
          <option value="all">All Methods</option>
          {METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <LoadingSpinner label="Loading API library..." />
      ) : apis.length === 0 ? (
        <EmptyState
          icon={Webhook}
          title="No API references yet"
          description="Save REST endpoints, authentication headers, and sample request/response payloads."
          action={
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={16} /> Add API Reference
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {apis.map((item) => {
              const active = selected?._id === item._id;
              return (
                <div
                  key={item._id}
                  className="card card-interactive"
                  onClick={() => handleSelectApi(item)}
                  style={{
                    cursor: 'pointer',
                    padding: 14,
                    borderColor: active ? 'var(--accent-purple)' : undefined,
                    background: active ? 'var(--bg-tertiary)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</div>
                    <span className={`badge mono ${METHOD_BADGE[item.method] || ''}`}>
                      {item.method}
                    </span>
                  </div>
                  <div
                    className="mono"
                    style={{
                      fontSize: 11.5,
                      color: 'var(--text-muted)',
                      marginTop: 5,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.baseUrl}
                    {item.endpoint}
                  </div>
                </div>
              );
            })}
          </div>

          {selected && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 12,
                  paddingBottom: 14,
                  borderBottom: '1px solid var(--border-subtle)',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className={`badge mono ${METHOD_BADGE[selected.method] || ''}`}>
                      {selected.method}
                    </span>
                    <h2 style={{ fontSize: 18, fontWeight: 700 }}>{selected.name}</h2>
                    <span className="badge badge-purple">{selected.authType}</span>
                  </div>
                  {selected.description && (
                    <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 6 }}>
                      {selected.description}
                    </p>
                  )}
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

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  gap: 10,
                }}
              >
                <code className="mono" style={{ fontSize: 13, wordBreak: 'break-all' }}>
                  {selected.baseUrl}
                  {selected.endpoint}
                </code>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => copyText(`${selected.baseUrl}${selected.endpoint}`, 'URL')}
                >
                  <Copy size={14} />
                </button>
              </div>

              {selected.headers?.length > 0 && (
                <div>
                  <div className="field-label" style={{ marginBottom: 6 }}>
                    Request Headers
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {selected.headers.map((h, i) => (
                      <div
                        key={i}
                        className="mono"
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 2fr',
                          gap: 10,
                          padding: '7px 12px',
                          background: 'var(--bg-primary)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: 12.5,
                        }}
                      >
                        <span style={{ color: 'var(--accent-purple)' }}>{h.key}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{h.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selected.exampleRequest && (
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 6,
                    }}
                  >
                    <span className="field-label">Example Request</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => copyText(selected.exampleRequest, 'Example request')}
                    >
                      <Copy size={13} /> Copy
                    </button>
                  </div>
                  <pre
                    className="mono"
                    style={{
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      padding: 12,
                      overflowX: 'auto',
                      fontSize: 12.5,
                    }}
                  >
                    {selected.exampleRequest}
                  </pre>
                </div>
              )}

              {selected.exampleResponse && (
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 6,
                    }}
                  >
                    <span className="field-label">Example Response</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => copyText(selected.exampleResponse, 'Example response')}
                    >
                      <Copy size={13} /> Copy
                    </button>
                  </div>
                  <pre
                    className="mono"
                    style={{
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      padding: 12,
                      overflowX: 'auto',
                      fontSize: 12.5,
                    }}
                  >
                    {selected.exampleResponse}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit API Reference' : 'New API Reference'}
        maxWidth={780}
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">API Name</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Stripe Create Checkout Session"
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label">Auth Type</label>
              <select
                className="select"
                value={form.authType}
                onChange={(e) => setForm({ ...form, authType: e.target.value })}
              >
                {AUTH_TYPES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '120px 2fr 1.2fr', gap: 10 }}>
            <div className="field-group">
              <label className="field-label">Method</label>
              <select
                className="select"
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value })}
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Base URL</label>
              <input
                className="input mono"
                value={form.baseUrl}
                onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
                placeholder="https://api.example.com"
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label">Endpoint</label>
              <input
                className="input mono"
                value={form.endpoint}
                onChange={(e) => setForm({ ...form, endpoint: e.target.value })}
                placeholder="/v1/users"
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Description</label>
            <input
              className="input"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What does this endpoint do?"
            />
          </div>

          <div className="field-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="field-label">Request Headers</label>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setForm({ ...form, headers: [...form.headers, { key: '', value: '' }] })
                }
              >
                <Plus size={12} /> Add Header
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {form.headers.map((h, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="input mono"
                    placeholder="Header key"
                    value={h.key}
                    onChange={(e) => updateHeaderRow(idx, 'key', e.target.value)}
                  />
                  <input
                    className="input mono"
                    placeholder="Header value"
                    value={h.value}
                    onChange={(e) => updateHeaderRow(idx, 'value', e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() =>
                      setForm({
                        ...form,
                        headers: form.headers.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Example Request</label>
              <textarea
                className="textarea mono"
                value={form.exampleRequest}
                onChange={(e) => setForm({ ...form, exampleRequest: e.target.value })}
                placeholder='{"email": "dev@example.com"}'
              />
            </div>
            <div className="field-group">
              <label className="field-label">Example Response</label>
              <textarea
                className="textarea mono"
                value={form.exampleResponse}
                onChange={(e) => setForm({ ...form, exampleResponse: e.target.value })}
                placeholder='{"id": "usr_123", "status": "active"}'
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Tags</label>
            <TagInput tags={form.tags} onChange={(tags) => setForm({ ...form, tags })} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create API Reference'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ApiLibraryPage;
