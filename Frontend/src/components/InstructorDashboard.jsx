import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';
import { 
  Users, 
  BookOpen, 
  TrendingUp, 
  FileText, 
  Search, 
  User, 
  Moon, 
  PlusCircle,
  GraduationCap,
  X
} from 'lucide-react';
import './Dashboard.css';

const InstructorDashboard = () => {
  const [stats, setStats] = useState({
    activeCourses: 0,
    pendingReviews: 0,
    totalStudents: 0,
    avgCompletion: 87
  });
  const [courses, setCourses] = useState([]);
  const [pendingSubmissions, setPendingSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [gradeData, setGradeData] = useState({
    grade: '',
    feedback: ''
  });
  const [assignmentData, setAssignmentData] = useState({
    course_id: '',
    title: '',
    description: '',
    due_date: ''
  });
  const [assignmentFile, setAssignmentFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef(null);

  const fetchInstructorData = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      // Fetch courses, reports, and pending submissions
      const [coursesRes, reportsRes, pendingRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/admin/courses`, config),
        axios.get(`${API_BASE_URL}/reports/course-completion`, config),
        axios.get(`${API_BASE_URL}/assignments/pending-submissions`, config)
      ]);

      const allCourses = coursesRes.data.data || [];
      const reports = reportsRes.data.data || [];
      const pending = pendingRes.data.data || [];

      // Map courses with student counts from reports
      const coursesWithStats = allCourses.map(course => {
        const cId = course.course_id || course.id || course.fld_id;
        const cName = course.course_name || course.fld_course_name;
        const report = reports.find(r => r.course_id === cId);
        return {
          ...course,
          course_id: cId,
          course_name: cName,
          studentCount: report ? report.total_enrolled : 0,
          courseCode: (cName || '').split(' ')[0] || 'CS',
          color: (cName || '').toLowerCase().includes('math') ? '#10B981' : '#3B82F6'
        };
      });

      setCourses(coursesWithStats);
      setPendingSubmissions(pending);
      
      // Update stats based on real data
      setStats(prev => ({
        ...prev,
        activeCourses: allCourses.length,
        pendingReviews: pending.length,
        totalStudents: reports.reduce((acc, r) => acc + parseInt(r.total_enrolled || 0), 0)
      }));

    } catch (error) {
      console.error('Error fetching instructor stats:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInstructorData();
  }, []);

  const handleGradeClick = (sub) => {
    setSelectedSubmission(sub);
    setShowGradeModal(true);
  };

  const handleGradeSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_BASE_URL}/assignments/grade`, {
        submission_id: selectedSubmission.submission_id,
        ...gradeData
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.status === 'success') {
        alert('Graded successfully!');
        setShowGradeModal(false);
        setGradeData({ grade: '', feedback: '' });
        fetchInstructorData(); // Refresh list
      } else {
        alert('Error: ' + response.data.message);
      }
    } catch (error) {
      console.error('Error grading:', error);
      alert('Failed to grade submission');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('course_id', assignmentData.course_id);
      formData.append('title', assignmentData.title);
      formData.append('description', assignmentData.description);
      formData.append('due_date', assignmentData.due_date);
      if (assignmentFile) {
        formData.append('file', assignmentFile);
      }

      const response = await axios.post(`${API_BASE_URL}/assignments`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.status === 'success') {
        alert('Assignment created successfully!');
        setShowModal(false);
        setAssignmentData({
          course_id: '',
          title: '',
          description: '',
          due_date: ''
        });
        setAssignmentFile(null);
      } else {
        alert('Error: ' + response.data.message);
      }
    } catch (error) {
      console.error('Error creating assignment:', error);
      alert('Failed to create assignment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="instructor-layout-v4">
      <header className="header-v4">
        <div className="title-section-v4">
          <h1>Dashboard</h1>
          <p>Welcome back! Here's your academic overview</p>
        </div>
        <div className="header-actions-v4">
          <div className="search-v4">
            <Search size={18} />
            <input type="text" placeholder="Search courses..." />
          </div>
        </div>
      </header>

      <div className="main-content-v4">
        <div className="action-row-v4">
          <button className="create-btn-v4" onClick={() => setShowModal(true)}>
            <PlusCircle size={18} />
            Create Assignment
          </button>
        </div>

        {showModal && (
          <div className="modal-overlay-v4">
            <div className="modal-content-v4">
              <div className="modal-header-v4">
                <h3>Create New Assignment</h3>
                <button className="close-btn-v4" onClick={() => setShowModal(false)}>
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleCreateAssignment} className="assignment-form-v4">
                <div className="form-group-v4">
                  <label>Select Course</label>
                  <select 
                    required
                    value={assignmentData.course_id}
                    onChange={(e) => setAssignmentData({...assignmentData, course_id: e.target.value})}
                  >
                    <option value="">Choose a course...</option>
                    {courses.map(course => (
                      <option key={course.course_id} value={course.course_id}>
                        {course.course_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group-v4">
                  <label>Assignment Title</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Midterm Project"
                    value={assignmentData.title}
                    onChange={(e) => setAssignmentData({...assignmentData, title: e.target.value})}
                  />
                </div>
                <div className="form-group-v4">
                  <label>Description</label>
                  <textarea 
                    required
                    placeholder="Describe the assignment..."
                    value={assignmentData.description}
                    onChange={(e) => setAssignmentData({...assignmentData, description: e.target.value})}
                  ></textarea>
                </div>
                <div className="form-group-v4">
                  <label>Due Date</label>
                  <input 
                    type="date" 
                    required
                    value={assignmentData.due_date}
                    onChange={(e) => setAssignmentData({...assignmentData, due_date: e.target.value})}
                  />
                </div>
                <div className="form-group-v4">
                  <label>Resource Materials (Optional)</label>
                  <div className="file-upload-wrapper-v4">
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      onChange={(e) => setAssignmentFile(e.target.files[0])}
                      style={{ display: 'none' }}
                    />
                    <div className="file-upload-btn-v4" onClick={() => fileInputRef.current.click()}>
                      <PlusCircle size={18} />
                      <span>{assignmentFile ? assignmentFile.name : 'Select a file'}</span>
                    </div>
                    {assignmentFile && (
                      <button type="button" className="clear-file-v4" onClick={() => setAssignmentFile(null)}>
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
                <button type="submit" className="submit-btn-v4" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Assignment'}
                </button>
              </form>
            </div>
          </div>
        )}

        {showGradeModal && (
          <div className="modal-overlay-v4">
            <div className="modal-content-v4">
              <div className="modal-header-v4">
                <h3>Grade Submission</h3>
                <button className="close-btn-v4" onClick={() => setShowGradeModal(false)}>
                  <X size={20} />
                </button>
              </div>
              <div className="grading-details-v4">
                <p><strong>Student:</strong> {selectedSubmission?.student_name}</p>
                <p><strong>Assignment:</strong> {selectedSubmission?.assignment_title}</p>
              </div>
              <form onSubmit={handleGradeSubmit} className="assignment-form-v4">
                <div className="form-group-v4">
                  <label>Grade</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. A, 95, etc."
                    value={gradeData.grade}
                    onChange={(e) => setGradeData({...gradeData, grade: e.target.value})}
                  />
                </div>
                <div className="form-group-v4">
                  <label>Feedback</label>
                  <textarea 
                    placeholder="Provide feedback to the student..."
                    value={gradeData.feedback}
                    onChange={(e) => setGradeData({...gradeData, feedback: e.target.value})}
                  ></textarea>
                </div>
                <button type="submit" className="submit-btn-v4" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Confirm Grade'}
                </button>
              </form>
            </div>
          </div>
        )}

        <div className="stats-grid-v4">
          <div className="stat-card-v4">
            <div className="stat-header-v4">
              <span>Active Courses</span>
              <GraduationCap size={16} color="#6B7280" />
            </div>
            <div className="stat-main-v4">
              <h2>{stats.activeCourses}</h2>
              <p>Fall 2024</p>
            </div>
          </div>
          <div className="stat-card-v4">
            <div className="stat-header-v4">
              <span>Pending Reviews</span>
              <FileText size={16} color="#6B7280" />
            </div>
            <div className="stat-main-v4">
              <h2>{stats.pendingReviews}</h2>
              <p>Requires attention</p>
            </div>
          </div>
          <div className="stat-card-v4">
            <div className="stat-header-v4">
              <span>Total Students</span>
              <Users size={16} color="#6B7280" />
            </div>
            <div className="stat-main-v4">
              <h2>{stats.totalStudents}</h2>
              <p>Across all courses</p>
            </div>
          </div>
          <div className="stat-card-v4">
            <div className="stat-header-v4">
              <span>Avg. Completion</span>
              <TrendingUp size={16} color="#6B7280" />
            </div>
            <div className="stat-main-v4">
              <h2>{stats.avgCompletion}%</h2>
              <p className="positive">+5% from last week</p>
            </div>
          </div>
        </div>

        <div className="content-columns-v4">
          <section className="pending-section-v4">
            <div className="section-title-v4">
              <h3>Pending Submissions</h3>
              <p>{pendingSubmissions.length} pending</p>
            </div>
            <div className="pending-list-v4">
              {pendingSubmissions.length === 0 ? (
                <p className="no-pending-v4">All caught up! No pending submissions.</p>
              ) : (
                pendingSubmissions.map(sub => (
                  <div key={sub.submission_id} className="pending-item-v4">
                    <div className="student-info-v4">
                      <div className="avatar-placeholder-v4"></div>
                      <div className="sub-details-v4">
                        <h4>{sub.student_name}</h4>
                        <p>{sub.assignment_title} • Submitted {new Date(sub.submitted_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <button className="grade-btn-v4" onClick={() => handleGradeClick(sub)}>Grade</button>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="courses-section-v4">
            <div className="section-title-v4">
              <h3>My Courses</h3>
              <p>Active courses this semester</p>
            </div>
            <div className="courses-list-v4">
              {courses.slice(0, 2).map((course, i) => (
                <div key={i} className="course-item-v4">
                  <div className="course-icon-v4">
                    <BookOpen size={20} color="#FFFFFF" />
                  </div>
                  <div className="course-info-v4">
                    <div className="course-top-v4">
                      <span className="course-code-v4">{course.courseCode}</span>
                      <h4>{course.course_name || course.fld_course_name}</h4>
                    </div>
                    <div className="course-bottom-v4">
                      <Users size={14} />
                      <span>{course.studentCount} students</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <style>{`
        .instructor-layout-v4 {
          background-color: #FFFFFF; /* White background */
          min-height: 100vh;
          padding: 20px 30px;
          color: #4B5563; /* Dark Gray for fonts */
          font-family: 'Inter', sans-serif;
          width: 100%;
          box-sizing: border-box;
        }

        .header-v4 {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 30px;
        }

        .title-section-v4 h1 {
          font-size: 2.2rem;
          font-weight: 800;
          margin: 0;
          color: #111827; /* Darker Gray for Titles */
        }

        .title-section-v4 p {
          color: #4B5563; /* Dark Gray */
          margin: 5px 0 0;
          font-weight: 500;
        }

        .header-actions-v4 {
          display: flex;
          align-items: center;
          gap: 20px;
        }

        .search-v4 {
          background: #F3F4F6; /* Light Gray */
          padding: 10px 20px;
          border-radius: 50px;
          display: flex;
          align-items: center;
          gap: 12px;
          width: 350px;
        }

        .search-v4 input {
          border: none;
          background: transparent;
          outline: none;
          width: 100%;
          font-size: 0.95rem;
          color: #4B5563;
        }

        .action-row-v4 {
          display: flex;
          justify-content: flex-end;
          margin-bottom: 20px;
        }

        .create-btn-v4 {
          background-color: #1E40AF; /* Blue */
          color: white;
          border: none;
          padding: 10px 24px;
          border-radius: 10px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          transition: background 0.2s;
        }

        .create-btn-v4:hover {
          background-color: #1E3A8A;
        }

        /* Modal Styles */
        .modal-overlay-v4 {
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
        }

        .modal-content-v4 {
          background: white;
          padding: 30px;
          border-radius: 20px;
          width: 100%;
          max-width: 500px;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
        }

        .modal-header-v4 {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .modal-header-v4 h3 {
          margin: 0;
          font-size: 1.5rem;
          color: #111827;
        }

        .close-btn-v4 {
          background: none;
          border: none;
          cursor: pointer;
          color: #6B7280;
        }

        .file-upload-wrapper-v4 {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .file-upload-btn-v4 {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px;
          border: 2px dashed #E5E7EB;
          border-radius: 12px;
          cursor: pointer;
          color: #6B7280;
          font-size: 0.9rem;
          transition: all 0.2s;
        }

        .file-upload-btn-v4:hover {
          border-color: #1E40AF;
          background: #F3F4F6;
          color: #1E40AF;
        }

        .clear-file-v4 {
          background: #FEE2E2;
          color: #EF4444;
          border: none;
          padding: 8px;
          border-radius: 50%;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .assignment-form-v4 {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .form-group-v4 {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .form-group-v4 label {
          font-weight: 600;
          font-size: 0.9rem;
          color: #374151;
        }

        .form-group-v4 select,
        .form-group-v4 input,
        .form-group-v4 textarea {
          padding: 12px;
          border: 1px solid #D1D5DB;
          border-radius: 8px;
          font-size: 1rem;
          outline: none;
        }

        .form-group-v4 textarea {
          height: 100px;
          resize: none;
        }

        .submit-btn-v4 {
          background: #1E40AF;
          color: white;
          border: none;
          padding: 14px;
          border-radius: 10px;
          font-weight: 700;
          cursor: pointer;
          margin-top: 10px;
        }

        .grading-details-v4 {
          margin-bottom: 20px;
          padding: 15px;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }

        .grading-details-v4 p {
          margin: 5px 0;
          font-size: 0.95rem;
          color: #1e293b;
        }

        .no-pending-v4 {
          text-align: center;
          padding: 30px;
          color: #64748b;
          font-style: italic;
        }

        .stats-grid-v4 {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
          margin-bottom: 30px;
        }

        .stat-card-v4 {
          background: #F3F4F6; /* Light Gray */
          padding: 20px;
          border-radius: 16px;
        }

        .stat-header-v4 {
          display: flex;
          justify-content: space-between;
          align-items: center;
          color: #4B5563;
          font-size: 0.9rem;
          font-weight: 700;
          margin-bottom: 15px;
        }

        .stat-main-v4 h2 {
          font-size: 2rem;
          font-weight: 900;
          margin: 0;
          color: #111827; /* Darker Gray */
        }

        .stat-main-v4 p {
          margin: 5px 0 0;
          font-size: 0.85rem;
          color: #6B7280;
          font-weight: 600;
        }

        .positive { color: #059669 !important; } /* Green */

        .content-columns-v4 {
          display: grid;
          grid-template-columns: 1.8fr 1fr;
          gap: 30px;
        }

        .pending-section-v4, .courses-section-v4 {
          background: #F3F4F6; /* Light Gray */
          padding: 25px;
          border-radius: 20px;
        }

        .section-title-v4 h3 {
          font-size: 1.4rem;
          font-weight: 800;
          margin: 0;
          color: #111827;
        }

        .section-title-v4 p {
          color: #4B5563;
          font-size: 0.9rem;
          margin: 4px 0 20px;
          font-weight: 600;
        }

        .pending-item-v4 {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 15px 20px;
          background: #FFFFFF;
          border-radius: 12px;
          margin-bottom: 10px;
        }

        .student-info-v4 {
          display: flex;
          align-items: center;
          gap: 15px;
        }

        .avatar-placeholder-v4 {
          width: 42px;
          height: 42px;
          background: #E5E7EB;
          border-radius: 50%;
        }

        .sub-details-v4 h4 {
          margin: 0;
          font-size: 1rem;
          font-weight: 700;
          color: #111827;
        }

        .sub-details-v4 p {
          margin: 2px 0 0;
          font-size: 0.8rem;
          color: #4B5563;
          font-weight: 600;
        }

        .grade-btn-v4 {
          background-color: #059669; /* Green */
          color: white;
          border: none;
          padding: 8px 18px;
          border-radius: 8px;
          font-weight: 700;
          font-size: 0.9rem;
          cursor: pointer;
          transition: background 0.2s;
        }

        .grade-btn-v4:hover {
          background-color: #047857;
        }

        .courses-list-v4 {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .course-item-v4 {
          display: flex;
          gap: 15px;
          padding: 15px;
          background: #FFFFFF;
          border-radius: 12px;
          cursor: pointer;
          transition: transform 0.2s;
        }

        .course-item-v4:hover {
          transform: translateY(-2px);
        }

        .course-icon-v4 {
          width: 48px;
          height: 48px;
          background-color: #1E40AF;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          flex-shrink: 0;
          box-shadow: 0 2px 8px rgba(30, 64, 175, 0.3);
        }

        .course-top-v4 {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .course-code-v4 {
          font-weight: 800;
          font-size: 0.85rem;
          color: #4B5563;
        }

        .course-info-v4 h4 {
          margin: 0;
          font-size: 1rem;
          font-weight: 700;
          color: #111827;
        }

        .course-bottom-v4 {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #4B5563;
          font-size: 0.85rem;
          margin-top: 4px;
          font-weight: 600;
        }
      `}</style>
    </div>
  );
};

export default InstructorDashboard;
