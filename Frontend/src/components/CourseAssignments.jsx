import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';
import { 
  ArrowLeft, 
  Plus, 
  Edit2, 
  Trash2, 
  Calendar, 
  FileText, 
  Clock,
  X,
  Save,
  AlertCircle
} from 'lucide-react';

const CourseAssignments = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    due_date: ''
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCourseAndAssignments();
  }, [courseId]);

  const fetchCourseAndAssignments = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };

      // Fetch Course Details
      const courseRes = await axios.get(`${API_BASE_URL}/courses/${courseId}`, config);
      const courseData = Array.isArray(courseRes.data) ? courseRes.data[0] : courseRes.data.data || courseRes.data;
      setCourse(courseData);

      // Fetch Assignments
      const assignmentsRes = await axios.get(`${API_BASE_URL}/assignments/course/${courseId}`, config);
      if (assignmentsRes.data.status === 'success') {
        setAssignments(assignmentsRes.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (assignment) => {
    setSelectedAssignment(assignment);
    setFormData({
      title: assignment.title,
      description: assignment.description,
      due_date: assignment.due_date.split(' ')[0] // Format for date input
    });
    setShowEditModal(true);
  };

  const handleDeleteAssignment = async (id) => {
    if (!window.confirm('Are you sure you want to delete this assignment?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await axios.delete(`${API_BASE_URL}/assignments/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.status === 'success') {
        setAssignments(assignments.filter(a => (a.id || a.assignment_id) !== id));
      } else {
        alert('Error: ' + response.data.message);
      }
    } catch (error) {
      console.error('Error deleting assignment:', error);
      alert('Failed to delete assignment');
    }
  };

  const handleUpdateAssignment = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(`${API_BASE_URL}/assignments`, {
        ...formData,
        id: selectedAssignment.id || selectedAssignment.assignment_id
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.status === 'success') {
        setShowEditModal(false);
        fetchCourseAndAssignments();
      } else {
        alert('Error: ' + response.data.message);
      }
    } catch (error) {
      console.error('Error updating assignment:', error);
      alert('Failed to update assignment');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading-state">Loading assignments...</div>;

  return (
    <div className="course-assignments-view">
      <header className="assignments-header">
        <button className="back-btn" onClick={() => navigate('/admin/courses')}>
          <ArrowLeft size={20} /> Back to Courses
        </button>
        <div className="header-content">
          <h1>{course?.course_name || 'Course'} Assignments</h1>
          <p>Manage and edit assignments for this course</p>
        </div>
      </header>

      <div className="assignments-container">
        {assignments.length === 0 ? (
          <div className="empty-assignments">
            <AlertCircle size={48} />
            <p>No assignments created for this course yet.</p>
            <button className="create-first-btn" onClick={() => navigate('/instructor-dashboard')}>
              Create One in Dashboard
            </button>
          </div>
        ) : (
          <div className="assignments-grid">
            {assignments.map((assignment) => (
              <div key={assignment.id || assignment.assignment_id} className="assignment-edit-card">
                <div className="card-header">
                  <h3>{assignment.title}</h3>
                  <div className="card-actions">
                    <button className="edit-icon-btn" onClick={() => handleEditClick(assignment)}>
                      <Edit2 size={18} />
                    </button>
                    <button className="delete-icon-btn" onClick={() => handleDeleteAssignment(assignment.id || assignment.assignment_id)}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
                <div className="card-body">
                  <p className="description">{assignment.description}</p>
                  <div className="meta-info">
                    <div className="meta-item">
                      <Calendar size={16} />
                      <span>Due: {new Date(assignment.due_date).toLocaleDateString()}</span>
                    </div>
                    {assignment.file_path && (
                      <div className="meta-item">
                        <FileText size={16} />
                        <span>Has Attachment</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Edit Assignment</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleUpdateAssignment}>
              <div className="form-group">
                <label>Assignment Title</label>
                <input 
                  type="text" 
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea 
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                ></textarea>
              </div>
              <div className="form-group">
                <label>Due Date</label>
                <input 
                  type="date" 
                  required
                  value={formData.due_date}
                  onChange={(e) => setFormData({...formData, due_date: e.target.value})}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="cancel-btn" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="save-btn" disabled={saving}>
                  {saving ? 'Saving...' : <><Save size={18} /> Save Changes</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .course-assignments-view {
          padding: 30px;
          background: #f8fafc;
          min-height: 100vh;
          font-family: 'Inter', sans-serif;
        }

        .assignments-header {
          margin-bottom: 40px;
        }

        .back-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          background: none;
          border: none;
          color: #64748b;
          font-weight: 600;
          cursor: pointer;
          margin-bottom: 20px;
          padding: 0;
          transition: color 0.2s;
        }

        .back-btn:hover {
          color: #1e40af;
        }

        .header-content h1 {
          font-size: 2rem;
          color: #0f172a;
          margin: 0;
          font-weight: 800;
        }

        .header-content p {
          color: #64748b;
          margin: 5px 0 0;
          font-size: 1.1rem;
        }

        .assignments-container {
          max-width: 1200px;
        }

        .assignments-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
          gap: 25px;
        }

        .assignment-edit-card {
          background: white;
          border-radius: 16px;
          padding: 25px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
          border: 1px solid #e2e8f0;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .assignment-edit-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        }

        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 15px;
        }

        .card-header h3 {
          font-size: 1.25rem;
          color: #1e293b;
          margin: 0;
          font-weight: 700;
        }

        .card-actions {
          display: flex;
          gap: 10px;
        }

        .edit-icon-btn, .delete-icon-btn {
          background: #f1f5f9;
          border: none;
          padding: 8px;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
          color: #64748b;
        }

        .edit-icon-btn:hover {
          background: #dcfce7;
          color: #166534;
        }

        .delete-icon-btn:hover {
          background: #fee2e2;
          color: #991b1b;
        }

        .card-body .description {
          color: #475569;
          font-size: 0.95rem;
          line-height: 1.6;
          margin-bottom: 20px;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .meta-info {
          display: flex;
          gap: 20px;
          border-top: 1px solid #f1f5f9;
          padding-top: 15px;
        }

        .meta-item {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #64748b;
          font-size: 0.85rem;
          font-weight: 600;
        }

        .empty-assignments {
          text-align: center;
          padding: 60px;
          background: white;
          border-radius: 20px;
          border: 2px dashed #e2e8f0;
          color: #94a3b8;
        }

        .empty-assignments p {
          font-size: 1.2rem;
          margin: 15px 0 25px;
        }

        .create-first-btn {
          background: #1e40af;
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 10px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.2s;
        }

        .create-first-btn:hover {
          background: #1e3a8a;
        }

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
          padding: 35px;
          border-radius: 24px;
          width: 100%;
          max-width: 550px;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 25px;
        }

        .modal-header h2 {
          margin: 0;
          color: #0f172a;
          font-weight: 800;
        }

        .close-btn {
          background: none;
          border: none;
          color: #94a3b8;
          cursor: pointer;
        }

        .form-group {
          margin-bottom: 20px;
        }

        .form-group label {
          display: block;
          margin-bottom: 8px;
          font-weight: 700;
          color: #334155;
          font-size: 0.9rem;
        }

        .form-group input, .form-group textarea {
          width: 100%;
          padding: 12px 16px;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          font-size: 1rem;
          color: #1e293b;
          font-family: inherit;
          transition: border-color 0.2s;
        }

        .form-group input:focus, .form-group textarea:focus {
          outline: none;
          border-color: #1e40af;
          box-shadow: 0 0 0 3px rgba(30, 64, 175, 0.1);
        }

        .form-group textarea {
          height: 120px;
          resize: vertical;
        }

        .modal-footer {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 30px;
        }

        .cancel-btn {
          padding: 12px 24px;
          border-radius: 10px;
          font-weight: 700;
          background: #f1f5f9;
          color: #475569;
          border: none;
          cursor: pointer;
        }

        .save-btn {
          padding: 12px 24px;
          border-radius: 10px;
          font-weight: 700;
          background: #1e40af;
          color: white;
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .save-btn:hover {
          background: #1e3a8a;
        }

        .save-btn:disabled {
          background: #94a3b8;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
};

export default CourseAssignments;
