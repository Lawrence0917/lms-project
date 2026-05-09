import React, { useState, useMemo } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';
import { Search, UserPlus, Trash2, Edit2, ShieldCheck, Shield } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useDebounce } from '../hooks/useDebounce';

const UserManagement = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  
  // Get current user role
  const userStr = localStorage.getItem('user');
  const currentUser = userStr ? JSON.parse(userStr) : null;
  const isInstructorOnly = currentUser && (currentUser.role_id === 2 || currentUser.fld_role === 2);
  
  // Add/Edit User Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState({
    full_name: '',
    username: '',
    email: '',
    password: '',
    confirm_password: '',
    role_id: 3 // Default to Student
  });
  const [error, setError] = useState('');

  const fetchUsers = async () => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (response.data.status === 'success') {
      return response.data.data || [];
    } else {
      throw new Error(response.data.message || 'Failed to fetch users');
    }
  };

  const { data: users = [], isLoading: loading } = useQuery({
    queryKey: ['adminUsers'],
    queryFn: fetchUsers,
  });

  const addUserMutation = useMutation({
    mutationFn: async (newUserData) => {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_BASE_URL}/admin/users`, newUserData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    },
    onSuccess: (data) => {
      if (data.status === 'success') {
        setShowAddModal(false);
        setFormData({
          full_name: '',
          username: '',
          email: '',
          password: '',
          confirm_password: '',
          role_id: 3
        });
        queryClient.invalidateQueries(['adminUsers']);
      } else {
        setError(data.message || 'Failed to add student');
      }
    },
    onError: (err) => {
      setError(err.response?.data?.message || 'Error connecting to server');
    }
  });

  const updateUserMutation = useMutation({
    mutationFn: async (updatedUserData) => {
      const token = localStorage.getItem('token');
      const response = await axios.put(`${API_BASE_URL}/admin/users/${selectedUser.id || selectedUser.fld_acct_id}`, updatedUserData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    },
    onSuccess: (data) => {
      if (data.status === 'success') {
        setShowAddModal(false);
        setIsEditing(false);
        setSelectedUser(null);
        setFormData({
          full_name: '',
          username: '',
          email: '',
          password: '',
          confirm_password: '',
          role_id: 3
        });
        queryClient.invalidateQueries(['adminUsers']);
      } else {
        setError(data.message || 'Failed to update user');
      }
    },
    onError: (err) => {
      setError(err.response?.data?.message || 'Error updating user');
    }
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId) => {
      const token = localStorage.getItem('token');
      const response = await axios.delete(`${API_BASE_URL}/admin/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    },
    onSuccess: (data) => {
      if (data.status === 'success') {
        queryClient.invalidateQueries(['adminUsers']);
      } else {
        alert(data.message || 'Failed to delete user');
      }
    },
    onError: (err) => {
      alert(err.response?.data?.message || 'Error deleting user');
    }
  });

  const handleDeleteUser = (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      deleteUserMutation.mutate(userId);
    }
  };

  const handleEditClick = (user) => {
    setIsEditing(true);
    setSelectedUser(user);
    setFormData({
      full_name: user.full_name || '',
      username: user.username || '',
      email: '', // Email might be sensitive/encrypted, usually admins don't edit it here unless setup
      password: '',
      confirm_password: '',
      role_id: user.role_id || user.fld_role || 3
    });
    setShowAddModal(true);
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    setIsEditing(false);
    setSelectedUser(null);
    setFormData({
      full_name: '',
      username: '',
      email: '',
      password: '',
      confirm_password: '',
      role_id: 3
    });
    setError('');
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'role_id' ? parseInt(value) : value
    }));
  };

  const handleAddUser = (e) => {
    e.preventDefault();
    setError('');

    if (!isEditing && formData.password !== formData.confirm_password) {
      setError('Passwords do not match');
      return;
    }

    if (isEditing) {
      updateUserMutation.mutate(formData);
    } else {
      addUserMutation.mutate(formData);
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter(user => 
      user.username?.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
      user.full_name?.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
    );
  }, [users, debouncedSearchTerm]);

  return (
    <div className="management-view">
      <header className="view-header">
        <h1>User Management</h1>
        <div className="header-actions">
          <div className="search-container">
            <Search size={18} />
            <input 
              type="text" 
              placeholder="Search users..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="add-btn" onClick={() => setShowAddModal(true)}>
            <UserPlus size={18} /> Add Student
          </button>
        </div>
      </header>

      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{isEditing ? 'Edit User' : 'Add New Student'}</h2>
              <button className="close-btn" onClick={handleCloseModal}>&times;</button>
            </div>
            <form onSubmit={handleAddUser} className="add-user-form">
              {error && <div className="error-message">{error}</div>}
              
              <div className="form-group">
                <label>Full Name</label>
                <input 
                  type="text" 
                  name="full_name" 
                  value={formData.full_name} 
                  onChange={handleInputChange} 
                  required 
                  placeholder="e.g. John Doe"
                />
              </div>

              <div className="form-group">
                <label>Username</label>
                <input 
                  type="text" 
                  name="username" 
                  value={formData.username} 
                  onChange={handleInputChange} 
                  required 
                  placeholder="e.g. johndoe123"
                />
              </div>

              {!isEditing && (
                <>
                  <div className="form-group">
                    <label>Email</label>
                    <input 
                      type="email" 
                      name="email" 
                      value={formData.email} 
                      onChange={handleInputChange} 
                      required 
                      placeholder="e.g. john@example.com"
                    />
                  </div>

                  <div className="form-group">
                    <label>Password</label>
                    <input 
                      type="password" 
                      name="password" 
                      value={formData.password} 
                      onChange={handleInputChange} 
                      placeholder={isEditing ? "Leave blank to keep current" : "••••••••"}
                      required={!isEditing}
                    />
                  </div>

                  {!isEditing && (
                    <div className="form-group">
                      <label>Confirm Password</label>
                      <input 
                        type="password" 
                        name="confirm_password" 
                        value={formData.confirm_password} 
                        onChange={handleInputChange} 
                        required 
                        placeholder="••••••••"
                      />
                    </div>
                  )}
                </>
              )}

              <div className="form-group">
                <label>Role</label>
                <select 
                  name="role_id" 
                  value={formData.role_id} 
                  onChange={handleInputChange}
                  disabled={isInstructorOnly}
                >
                  <option value={3}>Student</option>
                  {!isInstructorOnly && (
                    <>
                      <option value={2}>Instructor</option>
                      <option value={1}>Admin</option>
                    </>
                  )}
                </select>
                {isInstructorOnly && <p className="field-hint">Instructors can only add Student accounts.</p>}
              </div>

              <div className="form-actions">
                <button type="button" className="cancel-btn" onClick={handleCloseModal}>Cancel</button>
                <button type="submit" className="submit-btn" disabled={addUserMutation.isPending || updateUserMutation.isPending}>
                  {isEditing ? (updateUserMutation.isPending ? 'Updating...' : 'Update User') : (addUserMutation.isPending ? 'Adding...' : 'Add Student')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="table-card">
        <table className="management-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="4" style={{ textAlign: 'center', padding: '40px' }}>Loading users...</td></tr>
            ) : filteredUsers.map((user, i) => (
              <tr key={i}>
                <td>
                  <div className="user-info-cell">
                    <div className="user-avatar-small">
                      {user.full_name?.charAt(0) || 'U'}
                    </div>
                    <div>
                      <div className="user-name">{user.full_name || 'No Name'}</div>
                      <div className="user-email">{user.username}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`role-tag role-${user.role_id || user.fld_role}`}>
                    {(user.role_id === 1 || user.fld_role === 1) ? <ShieldCheck size={14} /> : <Shield size={14} />}
                    {(user.role_id === 1 || user.fld_role === 1) ? 'Admin' : 
                     (user.role_id === 2 || user.fld_role === 2) ? 'Instructor' : 'Student'}
                  </span>
                </td>
                <td>
                  <span className="status-badge active">Active</span>
                </td>
                <td>
                  <div className="action-buttons">
                    <button 
                      className="icon-btn edit"
                      onClick={() => handleEditClick(user)}
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      className="icon-btn delete" 
                      onClick={() => handleDeleteUser(user.id || user.fld_acct_id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <style>{`
        .management-view {
          display: flex;
          flex-direction: column;
          gap: 30px;
          padding: 20px;
        }
        .view-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
          gap: 20px;
          flex-wrap: wrap;
        }
        .view-header h1 {
          font-size: 2rem;
          font-weight: 800;
          color: #1e293b;
          margin: 0;
        }
        .header-actions {
          display: flex;
          align-items: center;
          gap: 20px;
        }
        .search-container {
          display: flex;
          align-items: center;
          gap: 10px;
          background: white;
          padding: 8px 15px;
          border-radius: 10px;
          border: 1px solid #e2e8f0;
          width: 250px;
          transition: all 0.2s;
        }
        .search-container:focus-within {
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }
        .search-container input {
          border: none;
          background: transparent;
          width: 100%;
          font-size: 0.9rem;
          color: #1e293b;
        }
        .search-container input:focus {
          outline: none;
        }
        .search-container svg {
          color: #94a3b8;
        }
        .add-btn {
          background: var(--sidebar-bg);
          color: white;
          border: none;
          padding: 10px 20px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          cursor: pointer;
        }
        .table-card {
          background: white;
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 4px 15px rgba(0,0,0,0.05);
          border: 1px solid var(--border-color);
        }
        .management-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
        }
        .management-table th {
          background: #f9fafb;
          padding: 15px 20px;
          font-size: 0.85rem;
          color: var(--text-muted);
          font-weight: 600;
          border-bottom: 1px solid var(--border-color);
        }
        .management-table td {
          padding: 15px 20px;
          border-bottom: 1px solid var(--border-color);
          vertical-align: middle;
        }
        .user-info-cell {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .user-avatar-small {
          width: 35px;
          height: 35px;
          background: var(--primary-bg);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          color: var(--accent-blue);
        }
        .user-name {
          font-weight: 600;
          color: var(--text-main);
          font-size: 0.95rem;
        }
        .user-email {
          font-size: 0.8rem;
          color: var(--text-muted);
        }
        .role-tag {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 700;
        }
        .role-1 { background: #fee2e2; color: #dc2626; } /* Admin */
        .role-2 { background: #dbeafe; color: #1e40af; } /* Instructor */
        .role-3 { background: #f3f4f6; color: #4b5563; } /* Student */
        
        .status-badge {
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 0.75rem;
          font-weight: 600;
        }
        .status-badge.active { background: #d1fae5; color: #059669; }
        
        .action-buttons {
          display: flex;
          gap: 10px;
        }
        .icon-btn {
          background: none;
          border: 1px solid var(--border-color);
          padding: 6px;
          border-radius: 6px;
          cursor: pointer;
          color: var(--text-muted);
          transition: all 0.2s;
        }
        .icon-btn.edit:hover { color: var(--accent-blue); border-color: var(--accent-blue); }
        .icon-btn.delete:hover { color: #dc2626; border-color: #dc2626; }

        /* Modal Styles */
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(4px);
        }
        .modal-content {
          background: white;
          width: 100%;
          max-width: 500px;
          border-radius: 20px;
          padding: 30px;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
        }
        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 25px;
        }
        .modal-header h2 {
          font-size: 1.5rem;
          color: var(--text-main);
          margin: 0;
        }
        .close-btn {
          background: none;
          border: none;
          font-size: 2rem;
          color: var(--text-muted);
          cursor: pointer;
          line-height: 1;
        }
        .add-user-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .form-group label {
          font-size: 0.9rem;
          font-weight: 600;
          color: var(--text-main);
        }
        .form-group input, .form-group select {
          padding: 12px 15px;
          border: 1px solid var(--border-color);
          border-radius: 10px;
          font-size: 0.95rem;
          transition: border-color 0.2s;
        }
        .form-group input:focus {
          outline: none;
          border-color: var(--accent-blue);
        }
        .form-group select:disabled {
          background-color: #f3f4f6;
          cursor: not-allowed;
          color: var(--text-muted);
        }
        .field-hint {
          font-size: 0.75rem;
          color: var(--text-muted);
          margin: 0;
        }
        .form-actions {
          display: flex;
          gap: 15px;
          margin-top: 10px;
        }
        .cancel-btn {
          flex: 1;
          padding: 12px;
          border: 1px solid var(--border-color);
          background: white;
          border-radius: 10px;
          font-weight: 600;
          cursor: pointer;
        }
        .submit-btn {
          flex: 2;
          padding: 12px;
          background: var(--sidebar-bg);
          color: white;
          border: none;
          border-radius: 10px;
          font-weight: 600;
          cursor: pointer;
        }
        .submit-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
        .error-message {
          background: #fee2e2;
          color: #dc2626;
          padding: 12px;
          border-radius: 10px;
          font-size: 0.85rem;
          font-weight: 500;
        }
      `}</style>
    </div>
  );
};

export default UserManagement;
