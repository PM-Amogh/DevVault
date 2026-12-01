import { useState } from 'react';
import { Save, KeyRound, Palette, LogOut } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

const THEMES = [
  { id: 'dark', label: 'Charcoal Dark', desc: 'Balanced dark IDE workspace' },
  { id: 'midnight', label: 'Midnight OLED', desc: 'Deep contrast obsidian surface' },
  { id: 'light', label: 'Clean Light', desc: 'High-clarity daylight mode' },
];

const SettingsPage = () => {
  const { user, updateUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      showToast('Display name must be at least 2 characters', 'error');
      return;
    }

    setSavingProfile(true);
    try {
      const { data } = await api.put('/auth/profile', {
        name: name.trim(),
        bio: bio.trim(),
        preferences: { theme },
      });
      updateUser(data.user);
      showToast('Profile updated', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleThemeChange = async (nextTheme) => {
    setTheme(nextTheme);
    try {
      const { data } = await api.put('/auth/profile', {
        preferences: { theme: nextTheme },
      });
      updateUser(data.user);
      showToast(`Theme switched to ${nextTheme}`, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to persist theme', 'error');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match', 'error');
      return;
    }

    setSavingPassword(true);
    try {
      await api.put('/auth/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update password', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 820 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">User Settings</h1>
          <p className="page-subtitle">Manage your profile, security, and workspace theme</p>
        </div>
      </div>

      {/* Profile */}
      <form onSubmit={handleSaveProfile} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600 }}>Profile</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="field-group">
            <label className="field-label">Display Name</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label">Email</label>
            <input className="input" value={user?.email || ''} disabled />
          </div>
        </div>
        <div className="field-group">
          <label className="field-label">Bio</label>
          <textarea
            className="textarea"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Full-stack developer, building tools & APIs..."
            maxLength={300}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={savingProfile}>
            <Save size={15} />
            <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </div>
      </form>

      {/* Theme Preferences */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Palette size={16} style={{ color: 'var(--accent-purple)' }} />
          <h2 style={{ fontSize: 16, fontWeight: 600 }}>Theme Preference</h2>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 10,
          }}
        >
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleThemeChange(t.id)}
              className="card"
              style={{
                textAlign: 'left',
                padding: 14,
                borderColor: theme === t.id ? 'var(--accent-purple)' : undefined,
                background: theme === t.id ? 'var(--accent-glow)' : undefined,
              }}
            >
              <div style={{ fontWeight: 600, fontSize: 13.5 }}>{t.label}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                {t.desc}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Password */}
      <form onSubmit={handleChangePassword} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <KeyRound size={16} style={{ color: 'var(--accent-blue)' }} />
          <h2 style={{ fontSize: 16, fontWeight: 600 }}>Change Password</h2>
        </div>
        <div className="field-group">
          <label className="field-label">Current Password</label>
          <input
            type="password"
            className="input"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="field-group">
            <label className="field-label">New Password</label>
            <input
              type="password"
              className="input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label">Confirm New Password</label>
            <input
              type="password"
              className="input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-secondary" disabled={savingPassword}>
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>

      {/* Account Logout */}
      <div
        className="card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontWeight: 600 }}>Sign Out</div>
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
            End your current DevVault session on this device
          </div>
        </div>
        <button type="button" className="btn btn-danger" onClick={logout}>
          <LogOut size={15} /> Log Out
        </button>
      </div>
    </div>
  );
};

export default SettingsPage;
