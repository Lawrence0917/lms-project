import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config';
import { Search, Plus, Trash2, Edit2, BookOpen, Users, UserPlus, X, FileText, Upload, List, GraduationCap } from 'lucide-react';

const CourseManagement = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Add/Edit Course Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedCourseForEdit, setSelectedCourseForEdit] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    modules: [],
    materials: []
  });

  const fileInputRef = useRef(null);
  const [moduleInput, setModuleInput] = useState('');

  const addModule = () => {
    if (moduleInput.trim()) {
      setFormData(prev => ({
        ...prev,
        modules: [...prev.modules, moduleInput.trim()]
      }));
      setModuleInput('');
    }
  };

  const removeModule = (index) => {
    setFormData(prev => ({
      ...prev,
      modules: prev.modules.filter((_, i) => i !== index)
    }));
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setFormData(prev => ({
      ...prev,
      materials: [...prev.materials, ...files]
    }));
  };

  const removeMaterial = (index) => {
    setFormData(prev => ({
      ...prev,
      materials: prev.materials.filter((_, i) => i !== index)
    }));
  };

  // Enroll Student State
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE_URL}/admin/courses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.status === 'success') {
        setCourses(response.data.data || []);
      } else {
        console.error('Failed to fetch courses:', response.data.message);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      setLoadingStudents(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE_URL}/admin/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.status === 'success') {
        // Filter only students (role_id 3)
        const allUsers = response.data.data || [];
        setStudents(allUsers.filter(u => (u.role_id === 3 || u.fld_role === 3)));
      }
    } catch (error) {
      console.error('Error fetching students:', error);
    } finally {
      setLoadingStudents(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  const handleEnrollClick = (course) => {
    setSelectedCourse(course);
    setShowEnrollModal(true);
    fetchStudents();
  };

  const handleEnrollStudent = async (studentId) => {
    setSubmitting(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_BASE_URL}/enrollments`, {
        student_id: studentId,
        course_id: selectedCourse.course_id || selectedCourse.fld_id
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.status === 'success') {
        setShowEnrollModal(false);
        fetchCourses(); // Refresh to update student count
      } else {
        setError(response.data.message || 'Enrollment failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error enrolling student');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAddCourse = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      
      const courseData = new FormData();
      courseData.append('title', formData.title);
      courseData.append('description', formData.description);
      
      // Add modules
      formData.modules.forEach((module, index) => {
        courseData.append(`modules[${index}]`, module);
      });
      
      // Add materials (files)
      formData.materials.forEach((file, index) => {
        courseData.append(`materials[${index}]`, file);
      });

      if (isEditing) {
        // For PUT requests with files, some servers/configurations prefer POST with a method override or just POST
        // But let's try PUT first. If it fails, we might need to adjust.
        const response = await axios.put(`${API_BASE_URL}/courses/${selectedCourseForEdit.course_id || selectedCourseForEdit.fld_id}`, courseData, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        });

        if (response.data.status === 'success') {
          handleCloseModal();
          fetchCourses();
        } else {
          setError(response.data.message || 'Failed to update course');
        }
      } else {
        const response = await axios.post(`${API_BASE_URL}/courses`, courseData, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        });

        if (response.data.status === 'success') {
          handleCloseModal();
          fetchCourses();
        } else {
          setError(response.data.message || 'Failed to create course');
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error connecting to server');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (course) => {
    setIsEditing(true);
    setSelectedCourseForEdit(course);
    setFormData({
      title: course.course_name || course.fld_course_name || '',
      description: course.description || course.fld_description || '',
      modules: [], // Modules/Materials editing could be more complex, focusing on basic info first
      materials: []
    });
    setShowAddModal(true);
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    setIsEditing(false);
    setSelectedCourseForEdit(null);
    setFormData({ title: '', description: '', modules: [], materials: [] });
    setError('');
  };

  const handleDeleteCourse = async (courseId) => {
    if (!window.confirm('Are you sure you want to delete this course? All materials, assignments, and enrollments will be removed.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await axios.delete(`${API_BASE_URL}/courses/${courseId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.status === 'success') {
        fetchCourses(); // Refresh the list
      } else {
        alert(response.data.message || 'Failed to delete course');
      }
    } catch (err) {
      console.error('Error deleting course:', err);
      alert(err.response?.data?.message || 'Error deleting course');
    }
  };

  const filteredCourses = courses.filter(course => 
    (course.course_name || course.fld_course_name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredStudents = students.filter(s => 
    (s.full_name || '').toLowerCase().includes(studentSearch.toLowerCase()) ||
    (s.username || '').toLowerCase().includes(studentSearch.toLowerCase())
  );

  return (
    <div className="management-view">
      <header className="view-header">
        <h1>Course Management</h1>
        <div className="header-actions">
          <div className="search-container">
            <Search size={18} />
            <input 
              type="text" 
              placeholder="Search courses..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="add-btn" onClick={() => { setIsEditing(false); setShowAddModal(true); }}>
            <Plus size={18} /> New Course
          </button>
        </div>
      </header>

      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{isEditing ? 'Edit Course' : 'Create New Course'}</h2>
              <button className="close-btn" onClick={handleCloseModal}><X size={24} /></button>
            </div>
            <form onSubmit={handleAddCourse} className="add-course-form">
              {error && <div className="error-message">{error}</div>}
              
              <div className="form-group">
                <label>Course Title</label>
                <input 
                  type="text" 
                  name="title" 
                  value={formData.title} 
                  onChange={handleInputChange} 
                  required 
                  placeholder="e.g. Advanced Web Development"
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea 
                  name="description" 
                  value={formData.description} 
                  onChange={handleInputChange} 
                  required 
                  placeholder="Provide a brief overview of the course content..."
                  rows="4"
                />
              </div>

              {!isEditing && (
                <>
                  <div className="form-section-divider"></div>

                  <div className="form-group">
                    <label><List size={16} /> Course Modules</label>
                    <div className="input-with-button">
                      <input 
                        type="text" 
                        value={moduleInput} 
                        onChange={(e) => setModuleInput(e.target.value)}
                        placeholder="e.g. Introduction to PHP"
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addModule())}
                      />
                      <button type="button" className="add-module-btn" onClick={addModule}>Add</button>
                    </div>
                    <div className="module-tag-list">
                      {formData.modules.map((m, i) => (
                        <div key={i} className="module-tag">
                          <span>{m}</span>
                          <button type="button" onClick={() => removeModule(i)}><X size={14} /></button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label><FileText size={16} /> Course Materials</label>
                    <div className="file-upload-area" onClick={() => fileInputRef.current.click()}>
                      <input 
                        type="file" 
                        multiple 
                        ref={fileInputRef} 
                        style={{ display: 'none' }} 
                        onChange={handleFileChange}
                      />
                      <Upload size={24} color="#6366f1" />
                      <p>Click to upload course materials (PDF, PPT, DOCX)</p>
                    </div>
                    <div className="material-file-list">
                      {formData.materials.map((file, i) => (
                        <div key={i} className="material-file-item">
                          <FileText size={14} />
                          <span className="file-name">{file.name}</span>
                          <button type="button" onClick={() => removeMaterial(i)}><X size={14} /></button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div className="form-actions">
                <button type="button" className="cancel-btn" onClick={handleCloseModal}>Cancel</button>
                <button type="submit" className="submit-btn" disabled={submitting}>
                  {submitting ? (isEditing ? 'Updating...' : 'Creating...') : (isEditing ? 'Update Course' : 'Create Course')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEnrollModal && (
        <div className="modal-overlay">
          <div className="modal-content enroll-modal">
            <div className="modal-header">
              <h2>Enroll Student to {selectedCourse?.course_name || selectedCourse?.fld_course_name}</h2>
              <button className="close-btn" onClick={() => setShowEnrollModal(false)}><X size={24} /></button>
            </div>
            
            <div className="student-search-bar">
              <Search size={18} />
              <input 
                type="text" 
                placeholder="Search student name or username..." 
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
              />
            </div>

            {error && <div className="error-message">{error}</div>}

            <div className="student-list-container">
              {loadingStudents ? (
                <p>Loading students...</p>
              ) : filteredStudents.length === 0 ? (
                <p>No students found.</p>
              ) : (
                <div className="student-list">
                  {filteredStudents.map(student => (
                    <div key={student.id || student.fld_acct_id} className="student-item">
                      <div className="student-info">
                        <span className="student-name">{student.full_name}</span>
                        <span className="student-username">@{student.username}</span>
                      </div>
                      <button 
                        className="enroll-mini-btn"
                        onClick={() => handleEnrollStudent(student.id || student.fld_acct_id)}
                        disabled={submitting}
                      >
                        Enroll
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="management-grid">
        {loading ? (
          <p>Loading courses...</p>
        ) : filteredCourses.length === 0 ? (
          <p>No courses found.</p>
        ) : filteredCourses.map((course, i) => (
          <div key={i} className="course-mgmt-card">
            <div className="mgmt-card-header">
              <div className="course-icon-bg">
                <BookOpen size={24} color="white" />
              </div>
              <div className="mgmt-actions">
                <button className="icon-btn enroll" title="Enroll Student" onClick={() => handleEnrollClick(course)}>
                  <UserPlus size={16} />
                </button>
                <button className="icon-btn edit" onClick={() => handleEditClick(course)}><Edit2 size={16} /></button>
                <button 
                  className="icon-btn delete" 
                  onClick={() => handleDeleteCourse(course.course_id || course.fld_id)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <div className="mgmt-card-body">
              <h3>{course.course_name || course.fld_course_name}</h3>
              <p className="instructor">ID: {course.course_id || course.fld_id}</p>
              
              <div className="course-stats-v2">
                <div className="stat-item">
                  <GraduationCap size={18} />
                  <span>{course.student_count || 0} Students</span>
                </div>
                <div className="stat-item">
                  <FileText size={18} />
                  <span>{course.material_count || 0} Materials</span>
                </div>
              </div>

              <div className="course-progress-pill">
                <span>0 / 0</span>
              </div>

              <div className="card-actions-v2">
                <button 
                  className="view-details-btn"
                  onClick={() => navigate(`/admin/course/${course.course_id || course.fld_id}/assignments`)}
                >
                  View Assignments
                </button>
                <button 
                  className="open-course-btn"
                  onClick={() => navigate(`/course/${course.course_id || course.fld_id}`)}
                >
                  Open Course
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <style>{`
        .enroll-modal {
          max-width: 450px !important;
        }
        .student-search-bar {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #f3f4f6;
          padding: 10px 15px;
          border-radius: 10px;
          margin-bottom: 20px;
        }
        .student-search-bar input {
          border: none;
          background: transparent;
          width: 100%;
          font-size: 0.9rem;
        }
        .student-search-bar input:focus { outline: none; }
        
        .student-list-container {
          max-height: 300px;
          overflow-y: auto;
          margin-bottom: 10px;
        }
        .student-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .student-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 15px;
          background: #f9fafb;
          border-radius: 10px;
          border: 1px solid #e5e7eb;
        }
        .student-info {
          display: flex;
          flex-direction: column;
        }
        .student-name {
          font-weight: 700;
          color: #111827;
          font-size: 0.95rem;
        }
        .student-username {
          font-size: 0.8rem;
          color: #6b7280;
        }
        .enroll-mini-btn {
          padding: 6px 15px;
          background: #1e40af;
          color: white;
          border: none;
          border-radius: 6px;
          font-size: 0.85rem;
          font-weight: 700;
          cursor: pointer;
        }
        .enroll-mini-btn:hover { background: #1e3a8a; }
        .enroll-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .view-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 40px;
          gap: 20px;
          flex-wrap: wrap;
        }

        .view-header h1 {
          font-size: 2rem;
          font-weight: 800;
          color: #1e293b;
          margin: 0;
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

        .icon-btn.enroll:hover { color: #059669; border-color: #059669; }

        .management-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 25px;
        }
        .course-mgmt-card {
          background: white;
          border-radius: 20px;
          padding: 25px;
          box-shadow: 0 4px 15px rgba(0,0,0,0.05);
          border: 1px solid var(--border-color);
        }
        .mgmt-card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 20px;
        }
        .course-icon-bg {
          width: 50px;
          height: 50px;
          background: #1E40AF;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 10px rgba(30, 64, 175, 0.3);
        }
        .mgmt-actions {
          display: flex;
          gap: 8px;
        }
        .mgmt-card-body h3 {
          font-size: 1.1rem;
          margin-bottom: 5px;
          color: var(--text-main);
        }
        .mgmt-card-body .instructor {
          font-size: 0.85rem;
          color: var(--text-muted);
          margin-bottom: 20px;
        }
        .course-stats {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-top: 15px;
          border-top: 1px solid var(--border-color);
        }
        .stat-item {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.85rem;
          color: var(--text-body);
        }
        .status-tag {
          font-size: 0.75rem;
          padding: 4px 10px;
          border-radius: 20px;
          font-weight: 700;
        }
        .status-tag.active { background: #d1fae5; color: #059669; }
        
        .course-stats-v2 {
          display: flex;
          gap: 20px;
          margin-bottom: 15px;
        }
        .course-stats-v2 .stat-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.9rem;
          color: #4b5563;
          font-weight: 500;
        }
        .course-progress-pill {
          display: inline-block;
          background: #e0e7ff;
          color: #4338ca;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 0.8rem;
          font-weight: 600;
          margin-bottom: 20px;
        }
        .card-actions-v2 {
          display: flex;
          gap: 12px;
        }
        .view-details-btn, .open-course-btn {
          flex: 1;
          padding: 10px;
          border-radius: 10px;
          font-weight: 600;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all 0.2s;
          border: none;
        }
        .view-details-btn {
          background: white;
          color: var(--sidebar-bg);
          border: 1.5px solid var(--sidebar-bg);
        }
        .view-details-btn:hover {
          background: #f0f4ff;
        }
        .open-course-btn {
          background: var(--sidebar-bg);
          color: white;
        }
        .open-course-btn:hover {
          background: #1e3a8a;
        }
        
        .header-actions {
          display: flex;
          gap: 20px;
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
        .add-course-form {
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
        .form-group input, .form-group textarea {
          padding: 12px 15px;
          border: 1px solid var(--border-color);
          border-radius: 10px;
          font-size: 0.95rem;
          transition: border-color 0.2s;
          font-family: inherit;
        }
        .form-group input:focus, .form-group textarea:focus {
          outline: none;
          border-color: var(--accent-blue);
        }
        .form-section-divider {
          height: 1px;
          background: #e2e8f0;
          margin: 20px 0;
        }

        .input-with-button {
          display: flex;
          gap: 10px;
        }

        .add-module-btn {
          background: #6366f1;
          color: white;
          border: none;
          padding: 0 15px;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
        }

        .module-tag-list {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 10px;
        }

        .module-tag {
          background: #eff6ff;
          color: #2563eb;
          padding: 4px 12px;
          border-radius: 20px;
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.85rem;
          font-weight: 600;
          border: 1px solid #dbeafe;
        }

        .module-tag button {
          background: none;
          border: none;
          color: #2563eb;
          cursor: pointer;
          display: flex;
          align-items: center;
          padding: 0;
        }

        .file-upload-area {
          border: 2px dashed #cbd5e1;
          border-radius: 12px;
          padding: 20px;
          text-align: center;
          cursor: pointer;
          transition: all 0.2s;
          background: #f8fafc;
        }

        .file-upload-area:hover {
          border-color: #6366f1;
          background: #f1f5f9;
        }

        .file-upload-area p {
          margin: 10px 0 0;
          font-size: 0.85rem;
          color: #64748b;
          font-weight: 500;
        }

        .material-file-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-top: 10px;
        }

        .material-file-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 12px;
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          font-size: 0.85rem;
        }

        .material-file-item .file-name {
          flex: 1;
          color: #334155;
          font-weight: 500;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .material-file-item button {
          background: none;
          border: none;
          color: #94a3b8;
          cursor: pointer;
          padding: 2px;
        }

        .material-file-item button:hover {
          color: #ef4444;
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

export default CourseManagement;
