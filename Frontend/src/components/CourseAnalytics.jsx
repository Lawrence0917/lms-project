import React from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';
import { 
  BarChart3, 
  Users, 
  BookOpen, 
  TrendingUp, 
  CheckCircle2,
  AlertCircle,
  Trash2
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const CourseAnalytics = () => {
  const queryClient = useQueryClient();

  const fetchAnalytics = async () => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_BASE_URL}/reports/course-completion`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (response.data.status === 'success') {
      return response.data.data || [];
    }
    throw new Error(response.data.message || 'Failed to fetch analytics');
  };

  const { data: analytics = [], isLoading } = useQuery({
    queryKey: ['courseAnalytics'],
    queryFn: fetchAnalytics,
  });

  const deleteCourseMutation = useMutation({
    mutationFn: async (courseId) => {
      const token = localStorage.getItem('token');
      const response = await axios.delete(`${API_BASE_URL}/courses/${courseId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    },
    onSuccess: (data) => {
      if (data.status === 'success') {
        queryClient.invalidateQueries(['courseAnalytics']);
      } else {
        alert(data.message || 'Failed to delete course');
      }
    },
    onError: (err) => {
      alert(err.response?.data?.message || 'Error deleting course');
    }
  });

  const handleDeleteCourse = (courseId) => {
    if (window.confirm('Are you sure you want to delete this course? All materials, assignments, and enrollments will be removed. This action cannot be undone.')) {
      deleteCourseMutation.mutate(courseId);
    }
  };

  const totalEnrollments = analytics.reduce((acc, curr) => acc + parseInt(curr.total_enrolled || 0), 0);
  const avgSystemProgress = analytics.length > 0 
    ? (analytics.reduce((acc, curr) => acc + parseFloat(curr.average_progress || 0), 0) / analytics.length).toFixed(1)
    : 0;

  return (
    <div className="management-view analytics-view">
      <header className="view-header">
        <h1>Course Analytics</h1>
        <p className="view-subtitle">System-wide course performance and enrollment metrics</p>
      </header>

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-header">
            <span>Total Courses</span>
            <BookOpen size={20} color="#6366f1" />
          </div>
          <div className="stat-value">{analytics.length}</div>
          <div className="stat-sub">Active courses in system</div>
        </div>
        <div className="stat-card">
          <div className="stat-header">
            <span>Total Enrollments</span>
            <Users size={20} color="#10b981" />
          </div>
          <div className="stat-value">{totalEnrollments}</div>
          <div className="stat-sub">Across all subjects</div>
        </div>
        <div className="stat-card">
          <div className="stat-header">
            <span>Avg. Completion</span>
            <TrendingUp size={20} color="#f59e0b" />
          </div>
          <div className="stat-value">{avgSystemProgress}%</div>
          <div className="stat-sub">System-wide progress</div>
        </div>
      </div>

      <div className="analytics-grid">
        <div className="table-card">
          <div className="card-header">
            <h3>Course Performance Breakdown</h3>
          </div>
          <div className="table-wrapper">
            <table className="management-table">
              <thead>
                <tr>
                  <th>Course Name</th>
                  <th>Enrolled Students</th>
                  <th>Avg. Progress</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px' }}>Loading analytics...</td></tr>
                ) : analytics.length === 0 ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px' }}>No analytics data available.</td></tr>
                ) : analytics.map((item, i) => (
                  <tr key={i}>
                    <td>
                      <div className="course-info-cell">
                        <div className="course-icon-small">
                          <BookOpen size={16} />
                        </div>
                        <span className="course-name-text">{item.course_title}</span>
                      </div>
                    </td>
                    <td>
                      <div className="enrolled-badge">
                        <Users size={14} />
                        <span>{item.total_enrolled} Students</span>
                      </div>
                    </td>
                    <td>
                      <div className="progress-container-mini">
                        <div className="progress-bar-bg">
                          <div 
                            className="progress-bar-fill" 
                            style={{ width: `${item.average_progress}%`, background: parseFloat(item.average_progress) > 70 ? '#10b981' : '#6366f1' }}
                          ></div>
                        </div>
                        <span className="progress-text">{parseFloat(item.average_progress).toFixed(1)}%</span>
                      </div>
                    </td>
                    <td>
                      {parseFloat(item.average_progress) > 80 ? (
                        <span className="status-badge success"><CheckCircle2 size={12} /> High Engagement</span>
                      ) : parseFloat(item.average_progress) < 30 ? (
                        <span className="status-badge warning"><AlertCircle size={12} /> Needs Attention</span>
                      ) : (
                        <span className="status-badge active">On Track</span>
                      )}
                    </td>
                    <td>
                      <button 
                        className="icon-btn delete-course-btn" 
                        onClick={() => handleDeleteCourse(item.course_id)}
                        title="Delete Course"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .analytics-view {
          display: flex;
          flex-direction: column;
          gap: 20px;
          padding: 20px;
          min-height: 100%;
          background-color: var(--primary-bg);
        }
        .view-header {
          margin-bottom: 20px;
        }
        .view-header h1 {
          font-size: 2rem;
          font-weight: 800;
          color: #1e293b;
          margin: 0;
        }
        .view-subtitle {
          color: var(--text-muted);
          margin-top: 5px;
          font-size: 1rem;
        }
        .stats-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 20px;
          margin-bottom: 30px;
        }
        .stat-card {
          background: white;
          padding: 25px;
          border-radius: 20px;
          border: 1px solid var(--border-color);
          box-shadow: 0 4px 15px rgba(0,0,0,0.03);
        }
        .stat-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
          color: var(--text-muted);
          font-size: 0.9rem;
          font-weight: 600;
        }
        .stat-value {
          font-size: 2.2rem;
          font-weight: 800;
          color: var(--text-main);
          margin-bottom: 5px;
        }
        .stat-sub {
          font-size: 0.85rem;
          color: var(--text-muted);
        }
        .analytics-grid {
          width: 100%;
        }
        .table-card {
          background: white;
          border-radius: 20px;
          border: 1px solid var(--border-color);
          box-shadow: 0 4px 15px rgba(0,0,0,0.03);
          overflow: hidden;
        }
        .card-header {
          padding: 20px 25px;
          border-bottom: 1px solid var(--border-color);
          background-color: #fcfcfd;
        }
        .card-header h3 {
          margin: 0;
          font-size: 1.1rem;
          color: var(--text-main);
          font-weight: 700;
        }
        .table-wrapper {
          overflow-x: auto;
        }
        .management-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
        }
        .management-table th {
          background: #f9fafb;
          padding: 15px 25px;
          font-size: 0.85rem;
          color: var(--text-muted);
          font-weight: 600;
          border-bottom: 1px solid var(--border-color);
          text-transform: uppercase;
          letter-spacing: 0.025em;
        }
        .management-table td {
          padding: 18px 25px;
          border-bottom: 1px solid var(--border-color);
          vertical-align: middle;
          color: var(--text-body);
        }
        .course-info-cell {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .course-icon-small {
          width: 36px;
          height: 36px;
          background: #eef2ff;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #6366f1;
        }
        .course-name-text {
          font-weight: 700;
          color: var(--text-main);
          font-size: 0.95rem;
        }
        .enrolled-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-main);
          font-weight: 600;
          font-size: 0.9rem;
        }
        .progress-container-mini {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 180px;
        }
        .progress-bar-bg {
          flex: 1;
          height: 8px;
          background: #f1f5f9;
          border-radius: 10px;
          overflow: hidden;
        }
        .progress-bar-fill {
          height: 100%;
          border-radius: 10px;
          transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .progress-text {
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--text-main);
          min-width: 50px;
        }
        .status-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 0.8rem;
          font-weight: 700;
        }
        .status-badge.success { background: #d1fae5; color: #065f46; }
        .status-badge.warning { background: #ffedd5; color: #9a3412; }
        .status-badge.active { background: #e0e7ff; color: #3730a3; }

        .delete-course-btn {
          color: #ef4444;
          border-color: #fee2e2;
          background: #fef2f2;
          width: 36px;
          height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          border: 1px solid transparent;
          transition: all 0.2s;
          cursor: pointer;
        }

        .delete-course-btn:hover {
          background: #ef4444;
          color: white;
          border-color: #ef4444;
          transform: translateY(-2px);
          box-shadow: 0 4px 10px rgba(239, 68, 68, 0.2);
        }
      ` }} />
    </div>
  );
};

export default CourseAnalytics;
