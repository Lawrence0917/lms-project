import React, { useState, useMemo } from 'react';
import axios from 'axios';
import API_BASE_URL from '../config';
import { useNavigate } from 'react-router-dom';
import { Search, GraduationCap, FileText, BookOpen, Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useDebounce } from '../hooks/useDebounce';

const Courses = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const navigate = useNavigate();

  const fetchEnrolledCourses = async () => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (!userStr) throw new Error('User not found');
    
    const userData = JSON.parse(userStr);
    const config = { headers: { Authorization: `Bearer ${token}` } };
    
    const response = await axios.get(`${API_BASE_URL}/enrollments/student/${userData.id || userData.fld_acct_id}`, config);
    
    if (response.data.status === 'success') {
      return response.data.data || [];
    } else {
      throw new Error(response.data.message || 'Failed to fetch enrolled courses');
    }
  };

  const { data: courses = [], isLoading: loading, error } = useQuery({
    queryKey: ['enrolledCourses'],
    queryFn: fetchEnrolledCourses,
  });

  const filteredCourses = useMemo(() => {
    return courses.filter(c => 
      (c.course_name || c.fld_course_name || '').toLowerCase().includes(debouncedSearchTerm.toLowerCase())
    );
  }, [courses, debouncedSearchTerm]);

  if (error) return <div className="error-state">Error: {error.message}</div>;

  return (
    <div className="my-courses-view">
      <header className="courses-header">
        <div className="title-section">
          <h1>My Courses</h1>
          <p>Enrolled Courses</p>
        </div>
        <div className="search-box-modern">
          <Search size={22} color="#4B5563" />
          <input 
            type="text" 
            placeholder="Search courses..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </header>

      <div className="courses-grid-modern">
        {loading ? (
          <p>Loading your courses...</p>
        ) : filteredCourses.length === 0 ? (
          <div className="empty-state">
            <p>{searchTerm ? 'No courses found matching your search.' : "You haven't been enrolled in any courses yet."}</p>
          </div>
        ) : (
          filteredCourses.map((course, i) => (
            <div key={i} className="course-card-modern">
              <div className="card-header-gray">
                <div className="course-icon-square">
                  <BookOpen size={28} color="#FFFFFF" />
                </div>
                <h3 className="course-title-main">{course.course_name || course.fld_course_name}</h3>
                <div className="course-id-label">ID: {course.course_id || course.fld_id}</div>
              </div>
              <div className="card-footer-gray">
                <div className="prof-info">
                  <GraduationCap size={16} />
                  <span>Prof. {course.instructor_name || 'Instructor'}</span>
                </div>
                <div className="materials-info">
                  <FileText size={16} />
                  <span>{course.material_count || 0} materials</span>
                </div>
                <div className="students-info">
                  <Users size={16} />
                  <span>{course.student_count || 0} students enrolled</span>
                </div>
                <div className="action-row">
                  <button className="card-btn secondary" onClick={() => navigate(`/course/${course.course_id || course.fld_id}`)}>
                    View Details
                  </button>
                  <button className="card-btn primary" onClick={() => navigate(`/course/${course.course_id || course.fld_id}`)}>
                    Open Course
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <style>{`
        .my-courses-view {
          padding: 20px 30px;
          background: #f9fafb;
          min-height: 100vh;
        }
        .courses-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 40px;
        }
        .title-section h1 {
          font-size: 2.5rem;
          font-weight: 800;
          margin: 0;
          color: #111827;
        }
        .title-section p {
          font-size: 1.1rem;
          font-weight: 700;
          color: #374151;
          margin: 2px 0 0;
        }
        .search-box-modern {
          background: white;
          padding: 12px 25px;
          border-radius: 50px;
          display: flex;
          align-items: center;
          gap: 15px;
          width: 400px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.05);
        }
        .search-box-modern input {
          border: none;
          background: transparent;
          font-size: 1.1rem;
          width: 100%;
          color: #4B5563;
        }
        .search-box-modern input:focus { outline: none; }

        .courses-grid-modern {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 35px;
        }
        .course-card-modern {
          background: white;
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
          border: 1px solid var(--border-color);
          display: flex;
          flex-direction: column;
          transition: transform 0.2s;
        }
        .course-card-modern:hover {
          transform: translateY(-5px);
        }
        .card-header-gray {
          background: var(--sidebar-bg);
          padding: 25px;
          color: white;
          position: relative;
          min-height: 160px;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
        }
        .course-icon-square {
          width: 60px;
          height: 60px;
          background: #1E40AF;
          border-radius: 16px;
          position: absolute;
          top: 20px;
          left: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
        }
        .course-id-label {
          font-weight: 600;
          font-size: 0.9rem;
          margin-top: 4px;
          opacity: 0.8;
        }
        .course-title-main {
          font-size: 1.2rem;
          font-weight: 700;
          margin: 0;
          color: white;
        }
        .card-footer-gray {
          padding: 20px;
          background: white;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .prof-info, .materials-info, .students-info {
          display: flex;
          align-items: center;
          gap: 10px;
          color: var(--text-body);
          font-size: 0.9rem;
          font-weight: 600;
        }
        .prof-info :global(svg), .materials-info :global(svg), .students-info :global(svg) {
          color: var(--accent-blue);
        }
        .action-row {
          display: flex;
          gap: 12px;
          margin-top: auto;
          padding-top: 10px;
        }
        .card-btn {
          flex: 1;
          padding: 10px;
          border-radius: 8px;
          font-weight: 700;
          font-size: 0.85rem;
          cursor: pointer;
          border: none;
          transition: all 0.2s;
        }
        .card-btn.secondary {
          background: var(--primary-bg);
          color: var(--text-main);
          border: 1px solid var(--border-color);
        }
        .card-btn.primary {
          background: var(--sidebar-bg);
          color: white;
        }
        .card-btn:hover {
          opacity: 0.9;
        }
        .empty-state {
          grid-column: 1 / -1;
          padding: 40px;
          text-align: center;
          color: #6B7280;
          font-weight: 600;
        }
      `}</style>
    </div>
  );
};

export default Courses;
