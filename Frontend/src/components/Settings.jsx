import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';
import { User, Bell, Shield, Globe, Monitor, Save } from 'lucide-react';

const Settings = () => {
  const [profile, setProfile] = useState({
    name: '',
    username: '',
    email: '',
    phone_number: '',
    role_id: 3
  });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    const fetchProfile = async () => {
       try {
         const token = localStorage.getItem('token');
         const response = await axios.get(`${API_BASE_URL}/users/profile`, {
           headers: { Authorization: `Bearer ${token}` }
         });
        
        if (response.data.status === 'success') {
          const data = response.data.data;
          setProfile({
            name: data.fld_fname || data.name || '',
            username: data.fld_username || data.username || '',
            email: data.email || '',
            phone_number: data.fld_phone || data.phone_number || '',
            role_id: data.fld_role || data.role_id || 3
          });
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleSave = async () => {
    setMessage({ type: '', text: '' });
    try {
      const token = localStorage.getItem('token');
      // Mapping fields for the backend
      const payload = {
        full_name: profile.name,
        email: profile.email,
        phone_number: profile.phone_number
      };
      
      const response = await axios.put(`${API_BASE_URL}/users/profile`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.status === 'success') {
        setMessage({ type: 'success', text: 'Profile updated successfully!' });
      } else {
        setMessage({ type: 'error', text: response.data.message || 'Failed to update profile.' });
      }
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Error updating profile. Please try again.' 
      });
    }
  };

  if (loading) return <div className="management-view"><p>Loading profile...</p></div>;

  const isAdmin = profile.role_id === 1;
  const isInstructor = profile.role_id === 2;

  return (
    <div className="settings-view">
      <header className="view-header">
        <h1>Account Settings</h1>
      </header>

      {message.text && (
        <div className={`message-banner ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="settings-grid">
        <aside className="settings-nav">
          <div className="settings-nav-item active">
            <User size={18} /> Profile
          </div>
        </aside>

        <div className="settings-content">
          <section className="settings-section">
            <h3>Profile Information</h3>
            <p className="section-sub">Update your account details and public profile.</p>
            
            <div className="profile-edit-header">
              <div className="avatar-large">
                {profile.name?.charAt(0) || 'U'}
              </div>
              <button className="change-photo-btn">Change Photo</button>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Full Name</label>
                <input 
                  type="text" 
                  value={profile.name} 
                  onChange={(e) => setProfile({...profile, name: e.target.value})}
                  placeholder="Your Full Name"
                />
              </div>
              <div className="form-group">
                <label>Username</label>
                <input type="text" value={profile.username} disabled />
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input 
                  type="email" 
                  value={profile.email} 
                  onChange={(e) => setProfile({...profile, email: e.target.value})}
                  placeholder="your@email.com"
                />
              </div>
              <div className="form-group">
                <label>Phone Number</label>
                <input 
                  type="text" 
                  value={profile.phone_number} 
                  onChange={(e) => setProfile({...profile, phone_number: e.target.value})}
                  placeholder="+1 (555) 000-0000" 
                />
              </div>
            </div>
          </section>

          <section className="settings-section role-section">
            <h3>Role & Permissions</h3>
            <div className="role-display-box">
              <div className="role-icon-bg">
                <Shield size={24} color="#1E40AF" />
              </div>
              <div className="role-info">
                <strong>Current Role: {isAdmin ? 'Admin' : isInstructor ? 'Instructor' : 'Student'}</strong>
                <p>Your account has {profile.role_id === 3 ? 'standard' : 'elevated'} platform privileges.</p>
              </div>
            </div>
          </section>

          <div className="settings-actions">
            <button className="save-btn" onClick={handleSave}>
              <Save size={18} /> Save Changes
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .message-banner {
          padding: 12px 20px;
          border-radius: 10px;
          margin-bottom: 20px;
          font-weight: 600;
          font-size: 0.9rem;
        }
        .message-banner.success { background: #d1fae5; color: #065f46; border: 1px solid #34d399; }
        .message-banner.error { background: #fee2e2; color: #991b1b; border: 1px solid #f87171; }
        
        .settings-view {
          display: flex;
          flex-direction: column;
          gap: 30px;
        }
        .view-header {
          margin-bottom: 20px;
        }
        .save-btn {
          background: var(--sidebar-bg);
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          gap: 10px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 4px 12px rgba(30, 64, 175, 0.2);
        }
        .save-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 15px rgba(30, 64, 175, 0.3);
          opacity: 0.9;
        }
        .settings-actions {
          display: flex;
          justify-content: flex-end;
          margin-top: 10px;
          padding-bottom: 40px;
        }
        .settings-grid {
          display: grid;
          grid-template-columns: 240px 1fr;
          gap: 40px;
        }
        .settings-nav {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        .settings-nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 15px;
          border-radius: 8px;
          cursor: pointer;
          font-size: 0.95rem;
          font-weight: 500;
          color: var(--text-body);
          transition: all 0.2s;
        }
        .settings-nav-item:hover {
          background: rgba(0,0,0,0.03);
          color: var(--text-main);
        }
        .settings-nav-item.active {
          background: white;
          color: var(--accent-blue);
          box-shadow: 0 2px 5px rgba(0,0,0,0.05);
        }
        .settings-section {
          background: white;
          padding: 30px;
          border-radius: 20px;
          border: 1px solid var(--border-color);
          margin-bottom: 30px;
        }
        .settings-section h3 {
          margin-bottom: 5px;
        }
        .section-sub {
          font-size: 0.85rem;
          color: var(--text-muted);
          margin-bottom: 25px;
        }
        .profile-edit-header {
          display: flex;
          align-items: center;
          gap: 20px;
          margin-bottom: 30px;
        }
        .avatar-large {
          width: 80px;
          height: 80px;
          background: var(--primary-bg);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 2rem;
          font-weight: 700;
          color: var(--accent-blue);
        }
        .change-photo-btn {
          background: none;
          border: 1px solid var(--border-color);
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
        }
        .form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }
        .form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .form-group label {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--text-main);
        }
        .form-group input {
          padding: 10px 15px;
          border-radius: 8px;
          border: 1px solid var(--border-color);
          outline: none;
          font-size: 0.95rem;
        }
        .form-group input:focus {
          border-color: var(--accent-blue);
        }
        .form-group input:disabled {
          background: #f9fafb;
          cursor: not-allowed;
        }
        .role-display-box {
          display: flex;
          align-items: center;
          gap: 20px;
          background: #f0f7ff;
          padding: 20px;
          border-radius: 12px;
          border: 1px solid #dbeafe;
        }
        .role-icon-bg {
          width: 48px;
          height: 48px;
          background: white;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 5px rgba(0,0,0,0.05);
        }
        .role-info strong {
          color: #1e40af;
          display: block;
          margin-bottom: 2px;
        }
        .role-info p {
          font-size: 0.85rem;
          color: #60a5fa;
          margin: 0;
        }
      `}</style>
    </div>
  );
};

export default Settings;
