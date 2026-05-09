import React, { useState, useEffect } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, Clock, AlertCircle, X, Plus, Search, Database } from 'lucide-react';

const Tasks = () => {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const navigate = useNavigate();

  const fetchAssignments = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE_URL}/assignments`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.status === 'success') {
        setAssignments(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching assignments:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  const getStatus = (assignment) => {
    if (assignment.submission_status === 'submitted' || assignment.submission_status === 'graded') {
      return 'completed';
    }
    const dueDate = new Date(assignment.due_date);
    if (dueDate < new Date()) {
      return 'overdue';
    }
    return 'pending';
  };

  const filteredAssignments = assignments.filter(a => {
    const title = a.title || '';
    const courseName = a.course_name || '';
    const matchesSearch = title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          courseName.toLowerCase().includes(searchTerm.toLowerCase());
    const status = getStatus(a);
    const matchesTab = activeTab === 'all' || activeTab === status;
    return matchesSearch && matchesTab;
  });

  return (
    <div className="tasks-view-v3">
      <header className="modern-header-v3">
        <h1>All Tasks</h1>
        <p className="subtitle-v3">Manage your personal course and tasks</p>
      </header>

      <div className="filter-bar-v3">
        <div className="search-box-v3">
          <Search size={20} color="#4B5563" />
          <input 
            type="text" 
            placeholder="Search tasks..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="dropdown-filters-v3">
          <select className="filter-select-v3">
            <option>All Types</option>
          </select>
          <select className="filter-select-v3">
            <option>All Status</option>
          </select>
        </div>
      </div>

      <div className="status-tabs-v3">
        {['all', 'pending', 'completed', 'overdue'].map(tab => (
          <button 
            key={tab}
            className={`tab-btn-v3 ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'all' ? 'All tasks' : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      <div className="assignments-list-v3">
        {loading ? (
          <p>Loading assignments...</p>
        ) : filteredAssignments.length === 0 ? (
          <div className="empty-state-v3">No tasks found.</div>
        ) : (
          filteredAssignments.map((assignment, i) => {
            const status = getStatus(assignment);
            return (
              <div 
                key={i} 
                className="assignment-card-v3"
                onClick={() => navigate(`/assignment/${assignment.assignment_id}`)}
                style={{ cursor: 'pointer' }}
              >
                <div className="card-content-v3">
                  <h4>{assignment.title}</h4>
                  <div className="course-tag-v3">
                    {assignment.course_name} <Database size={14} />
                  </div>
                </div>
                <div className={`status-pill-v3 ${status}`}>
                  <Clock size={16} /> {status.toUpperCase()}
                </div>
              </div>
            );
          })
        )}
      </div>

      <style>{`
        .tasks-view-v3 {
          padding: 20px 30px;
          background: #FFFFFF;
          min-height: 100vh;
        }
        .modern-header-v3 h1 {
          font-size: 2.2rem;
          font-weight: 900;
          color: #111827;
          margin-bottom: 2px;
        }
        .subtitle-v3 {
          color: #4B5563;
          margin-bottom: 20px;
          font-weight: 500;
          font-size: 0.95rem;
        }
        .filter-bar-v3 {
          background: #F3F4F6;
          padding: 10px 20px;
          border-radius: 12px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
          max-width: 900px;
        }
        .search-box-v3 {
          display: flex;
          align-items: center;
          gap: 10px;
          flex: 1;
        }
        .search-box-v3 input {
          background: transparent;
          border: none;
          font-size: 1rem;
          color: #4B5563;
          width: 100%;
        }
        .search-box-v3 input:focus { outline: none; }
        .dropdown-filters-v3 {
          display: flex;
          gap: 10px;
        }
        .filter-select-v3 {
          background: #E5E7EB;
          border: 1px solid #D1D5DB;
          padding: 6px 12px;
          border-radius: 8px;
          color: #4B5563;
          font-size: 0.9rem;
          font-weight: 600;
        }
        .status-tabs-v3 {
          display: flex;
          gap: 10px;
          margin-bottom: 20px;
        }
        .tab-btn-v3 {
          padding: 8px 20px;
          border-radius: 10px;
          background: #F3F4F6;
          border: none;
          font-weight: 700;
          color: #4B5563;
          cursor: pointer;
          transition: all 0.2s;
          font-size: 0.9rem;
        }
        .tab-btn-v3.active {
          background: #059669; /* Green */
          color: white;
        }
        .assignments-list-v3 {
          display: flex;
          flex-direction: column;
          gap: 8px;
          max-width: 900px;
        }
        .assignment-card-v3 {
          background: #F3F4F6;
          padding: 15px 25px;
          border-radius: 15px;
          border: 1px solid #E5E7EB;
          display: flex;
          justify-content: space-between;
          align-items: center;
          transition: all 0.2s ease;
        }
        .assignment-card-v3:hover {
          background: #E5E7EB;
          transform: translateY(-2px);
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }
        .card-content-v3 h4 {
          font-size: 1rem;
          color: #111827;
          margin-bottom: 4px;
          font-weight: 700;
        }
        .course-tag-v3 {
          display: flex;
          align-items: center;
          gap: 6px;
          font-weight: 700;
          color: #4B5563;
          font-size: 0.9rem;
        }
        .status-pill-v3 {
          padding: 5px 15px;
          border-radius: 8px;
          font-size: 0.8rem;
          font-weight: 800;
          display: flex;
          align-items: center;
          gap: 5px;
          text-transform: uppercase;
        }
        .status-pill-v3.pending { background: #1E40AF; color: white; } /* Blue */
        .status-pill-v3.completed { background: #059669; color: white; } /* Green */
        .status-pill-v3.overdue { background: #DC2626; color: white; } /* Red */
        .empty-state-v3 {
          color: #6B7280;
          font-weight: 600;
          padding: 20px;
        }
      `}</style>
    </div>
  );
};

export default Tasks;
