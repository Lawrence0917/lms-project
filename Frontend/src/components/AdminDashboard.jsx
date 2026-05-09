import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config';
import { 
  Users, 
  BookOpen, 
  ShieldAlert, 
  TrendingUp, 
  Settings, 
  Database,
  UserCheck,
  Activity,
  ArrowRight,
  UserPlus,
  BarChart3,
  Clock
} from 'lucide-react';
import './Dashboard.css';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState({
    users: [],
    courses: [],
    stats: {
      totalUsers: 0,
      totalCourses: 0,
      activeSessions: 12,
      systemHealth: '98%',
      totalEnrollments: 0
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const token = localStorage.getItem('token');
        const config = { headers: { Authorization: `Bearer ${token}` } };
        
        const [usersRes, coursesRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/admin/users`, config),
          axios.get(`${API_BASE_URL}/admin/courses`, config)
        ]);

        const users = usersRes.data.data || [];
        const courses = coursesRes.data.data || [];

        setData({
          users: users.slice(0, 5), // Get last 5 users
          courses: courses.slice(0, 5), // Get last 5 courses
          stats: {
            totalUsers: users.length,
            totalCourses: courses.length,
            activeSessions: Math.floor(Math.random() * 20) + 10,
            systemHealth: '99.2%',
            totalEnrollments: 42 // Mocked for now
          }
        });
      } catch (error) {
        console.error('Error fetching admin stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, []);

  const adminStats = [
    { label: 'Platform Users', value: data.stats.totalUsers, sub: 'Total registered', icon: <Users size={24} color="#1E40AF" /> },
    { label: 'Active Courses', value: data.stats.totalCourses, sub: 'Across departments', icon: <BookOpen size={24} color="#059669" /> },
    { label: 'System Uptime', value: data.stats.systemHealth, sub: 'Server status', icon: <ShieldAlert size={24} color="#059669" /> },
    { label: 'Active Sessions', value: data.stats.activeSessions, sub: 'Users online', icon: <Activity size={24} color="#1E40AF" /> },
  ];

  return (
    <div className="dashboard admin-dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Admin Control Center</h1>
          <p className="welcome-msg">Real-time platform overview and system management</p>
        </div>
        <div className="header-actions">
          <button className="primary-btn" onClick={() => navigate('/admin/users')}>
            <UserPlus size={18} /> Add New Student
          </button>
        </div>
      </header>

      <div className="stats-row admin-stats">
        {adminStats.map((stat, i) => (
          <div key={i} className="stat-card">
            <div className="stat-header">
              <span>{stat.label}</span>
              {stat.icon}
            </div>
            <div className="stat-value">{stat.value}</div>
            <div className="stat-sub">{stat.sub}</div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="main-column">
          <section className="dashboard-section">
            <div className="section-header">
              <h2>Recent Users</h2>
              <button className="text-btn" onClick={() => navigate('/admin/users')}>
                View All <ArrowRight size={16} />
              </button>
            </div>
            <div className="table-card compact">
              <table className="management-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="3">Loading...</td></tr>
                  ) : data.users.map((user, i) => (
                    <tr key={i}>
                      <td>
                        <div className="user-info-cell">
                          <div className="user-avatar-small">{user.full_name?.charAt(0) || 'U'}</div>
                          <div>
                            <div className="user-name">{user.full_name}</div>
                            <div className="user-email">{user.username}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`role-tag role-${user.role_id}`}>
                          {user.role_id === 1 ? 'Admin' : user.role_id === 2 ? 'Instructor' : 'Student'}
                        </span>
                      </td>
                      <td><span className="status-badge active">Active</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="dashboard-section mt-30">
            <div className="section-header">
              <h2>Recent Courses</h2>
              <button className="text-btn" onClick={() => navigate('/admin/analytics')}>
                View Analytics <ArrowRight size={16} />
              </button>
            </div>
            <div className="quick-actions-grid">
              {data.courses.map((course, i) => (
                  <div key={i} className="action-card course-card-mini" onClick={() => navigate('/admin/analytics')}>
                    <div className="course-mini-icon">
                      <BookOpen size={20} color="#FFFFFF" />
                    </div>
                    <h4>{course.course_name || course.fld_course_name}</h4>
                  <div className="course-mini-meta">
                    <p>Prof. {course.instructor_name || 'System'}</p>
                    <p>{course.student_count || 0} Students</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="side-column">
          <div className="side-card">
            <h3>Quick Actions</h3>
            <div className="quick-links">
              <div className="quick-link-item" onClick={() => navigate('/admin/users')}>
                <UserCheck size={20} />
                <span>User Permissions</span>
              </div>
              <div className="quick-link-item" onClick={() => navigate('/admin/analytics')}>
                <BarChart3 size={20} />
                <span>Course Analytics</span>
              </div>
              <div className="quick-link-item">
                <Database size={20} />
                <span>System Backup</span>
              </div>
              <div className="quick-link-item" onClick={() => navigate('/settings')}>
                <Settings size={20} />
                <span>Global Settings</span>
              </div>
            </div>
          </div>

          <div className="side-card mt-20">
            <h3>System Logs</h3>
            <div className="activity-list">
              <div className="activity-item">
                <Clock size={16} color="#94A3B8" />
                <div className="activity-info">
                  <p><strong>Database</strong> backup completed</p>
                  <span>12 mins ago</span>
                </div>
              </div>
              <div className="activity-item">
                <Clock size={16} color="#94A3B8" />
                <div className="activity-info">
                  <p><strong>Security</strong> patch v1.4 applied</p>
                  <span>2 hours ago</span>
                </div>
              </div>
              <div className="activity-item">
                <Activity size={16} color="#94A3B8" />
                <div className="activity-info">
                  <p><strong>High Traffic</strong> peak detected</p>
                  <span>5 hours ago</span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <style>{`
        .admin-dashboard {
          padding-bottom: 40px;
        }
        .mt-30 { margin-top: 30px; }
        .mt-20 { margin-top: 20px; }
        
        .dashboard-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 30px;
        }

        .primary-btn {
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
          transition: all 0.2s;
        }
        .primary-btn:hover {
          opacity: 0.9;
        }
          opacity: 0.9;
          transform: translateY(-2px);
        }

        .text-btn {
          background: none;
          border: none;
          color: var(--accent-blue);
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 5px;
          cursor: pointer;
          font-size: 0.9rem;
        }

        .dashboard-section {
          background: white;
          border-radius: 20px;
          padding: 25px;
          box-shadow: 0 4px 15px rgba(0,0,0,0.05);
          border: 1px solid var(--border-color);
        }

        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        /* Table Styles */
        .management-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
        }
        .management-table th {
          background: #f9fafb;
          padding: 12px 20px;
          font-size: 0.8rem;
          color: var(--text-muted);
          font-weight: 600;
          border-bottom: 1px solid var(--border-color);
        }
        .management-table td {
          padding: 12px 20px;
          border-bottom: 1px solid var(--border-color);
          vertical-align: middle;
        }
        .user-info-cell {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .user-avatar-small {
          width: 32px;
          height: 32px;
          background: var(--primary-bg);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          color: var(--accent-blue);
          font-size: 0.8rem;
          flex-shrink: 0;
        }
        .user-name {
          font-weight: 600;
          color: var(--text-main);
          font-size: 0.85rem;
          line-height: 1.2;
        }
        .user-email {
          font-size: 0.75rem;
          color: var(--text-muted);
        }
        .role-tag {
          display: inline-flex;
          align-items: center;
          padding: 3px 8px;
          border-radius: 12px;
          font-size: 0.7rem;
          font-weight: 700;
        }
        .role-1 { background: #fee2e2; color: #dc2626; } /* Admin */
        .role-2 { background: #dbeafe; color: #1e40af; } /* Instructor */
        .role-3 { background: #f3f4f6; color: #4b5563; } /* Student */
        
        .status-badge {
          padding: 3px 8px;
          border-radius: 6px;
          font-size: 0.7rem;
          font-weight: 600;
        }
        .status-badge.active { background: #d1fae5; color: #059669; }

        .table-card.compact {
          margin: 0 -25px -25px;
          border-radius: 0 0 20px 20px;
          border: none;
          box-shadow: none;
          overflow: hidden;
        }

        .course-card-mini {
          padding: 20px !important;
          text-align: left !important;
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        
        .course-mini-icon {
          width: 40px;
          height: 40px;
          background: #1E40AF;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 10px;
          box-shadow: 0 2px 6px rgba(30, 64, 175, 0.3);
        }

        .course-mini-meta {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .course-mini-meta p {
          margin: 0;
          font-size: 0.75rem;
          color: var(--text-muted);
          font-weight: 500;
        }

        .side-card {
          background: white;
          border-radius: 20px;
          padding: 25px;
          box-shadow: 0 4px 15px rgba(0,0,0,0.05);
          border: 1px solid var(--border-color);
        }

        .quick-links {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-top: 20px;
        }

        .quick-link-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 15px;
          background: #F8FAFC;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.2s;
          color: var(--text-main);
          font-weight: 500;
          font-size: 0.9rem;
        }

        .quick-link-item:hover {
          background: #EFF6FF;
          color: var(--accent-blue);
        }

        .activity-item {
          display: flex;
          gap: 12px;
          margin-top: 15px;
          padding-bottom: 15px;
          border-bottom: 1px solid #F1F5F9;
        }
        
        .activity-item:last-child {
          border-bottom: none;
        }

        .activity-info p {
          font-size: 0.85rem;
          margin: 0;
          color: var(--text-main);
        }

        .activity-info span {
          font-size: 0.75rem;
          color: var(--text-muted);
        }
      `}</style>
    </div>
  );
};

export default AdminDashboard;
