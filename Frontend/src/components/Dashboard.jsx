import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config';
import { Search, ClipboardList, TrendingUp, GraduationCap, ClipboardCheck, FileText, BookOpen } from 'lucide-react';
import './Dashboard.css';

const Dashboard = () => {
  const [courses, setCourses] = useState([]);
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const userStr = localStorage.getItem('user');
        if (!userStr) return;
        
        const userData = JSON.parse(userStr);
        const config = { headers: { Authorization: `Bearer ${token}` } };
        
        // Fetch enrolled courses and progress data
        const [enrollRes, progressRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/enrollments/student/${userData.id || userData.fld_acct_id}`, config),
          axios.get(`${API_BASE_URL}/progress/student/${userData.id || userData.fld_acct_id}`, config)
        ]);

        if (enrollRes.data.status === 'success') {
          setCourses(enrollRes.data.data || []);
        }
        setProgress(progressRes.data.data || []);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const enrolledCourses = courses.filter(course => {
    const courseProgress = progress.find(p => (p.course_id || p.fld_course_id) === (course.course_id || course.fld_id));
    const percentage = courseProgress?.progress_percent || 0;
    if (activeTab === 'completed') return percentage === 100;
    return percentage < 100;
  });

  const stats = [
    { label: 'Total Tasks', value: '12', sub: '2 Completed', icon: <ClipboardCheck size={18} /> },
    { 
      label: 'Completion rate', 
      value: enrolledCourses.length > 0 
        ? `${Math.round(progress.reduce((acc, p) => acc + (p.progress_percent || 0), 0) / enrolledCourses.length)}%` 
        : '0%', 
      sub: 'Great Progress!', 
      icon: <ClipboardCheck size={18} /> 
    },
    { label: 'Enrolled Courses', value: enrolledCourses.length.toString(), sub: '2nd Semester', icon: <ClipboardCheck size={18} /> },
  ];

  return (
    <div className="dashboard-v3">
      <header className="dashboard-header-v3">
        <div className="title-area">
          <h1>Dashboard</h1>
          <p>Welcome back! Here's your academic overview</p>
        </div>
        <div className="search-bar-v3">
          <Search size={20} color="#4B5563" />
          <input type="text" placeholder="Search courses..." />
        </div>
      </header>

      <div className="dashboard-content-v3">
        <section className="status-section-v3">
          <h2>Status</h2>
          <div className="stats-grid-v3">
            {stats.map((stat, i) => (
              <div key={i} className="stat-card-v3">
                <div className="stat-content">
                  <span className="stat-label">{stat.label}</span>
                  <span className="stat-value">{stat.value}</span>
                  <span className="stat-sub">{stat.sub}</span>
                </div>
                <div className="stat-icon-v3">
                  {i === 0 ? <ClipboardList size={20} color="#1E40AF" /> : 
                   i === 1 ? <TrendingUp size={20} color="#059669" /> : 
                   <GraduationCap size={20} color="#1E40AF" />}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="courses-section-v3">
          <div className="section-header-v3">
            <h2>My Courses</h2>
            <div className="tabs-v3">
              <button 
                className={`tab-btn-v3 ${activeTab === 'active' ? 'active' : ''}`}
                onClick={() => setActiveTab('active')}
              >
                Active
              </button>
              <button 
                className={`tab-btn-v3 completed ${activeTab === 'completed' ? 'active' : ''}`}
                onClick={() => setActiveTab('completed')}
              >
                Completed
              </button>
            </div>
          </div>

          <div className="course-list-v3">
            {loading ? (
              <p>Loading courses...</p>
            ) : enrolledCourses.length === 0 ? (
              <p className="empty-msg">No active courses found.</p>
            ) : enrolledCourses.map((course, i) => {
              const courseProgress = progress.find(p => p.course_id === (course.course_id || course.fld_id));
              const percentage = courseProgress?.progress_percent || 0;
              const totalActivities = courseProgress?.total_assignments || 0;
              const completedActivities = courseProgress?.completed_assignments || 0;
              
              return (
                <div key={i} className="course-row-v3" onClick={() => navigate(`/course/${course.course_id || course.fld_id}`)}>
                  <div className="course-info-group">
                    <div className="course-icon-v3">
                      <BookOpen size={20} color="#FFFFFF" />
                    </div>
                    <div className="course-meta-v3">
                      <h4>{course.course_name || course.fld_course_name}</h4>
                      <div className="course-details-row">
                        <p>Prof. {course.instructor_name || 'Instructor'}</p>
                        <span className="dot-separator">•</span>
                        <p className="student-count">{course.student_count || 0} Students</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="progress-info-v3">
                    <span className="percentage-text-v3">Percentage complete {percentage}%</span>
                    <span className="activities-text-v3">{completedActivities} out of {totalActivities} activities done</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <style>{`
        .dashboard-v3 {
          padding: 20px 30px;
          background: #FFFFFF;
          min-height: 100vh;
        }
        .dashboard-header-v3 {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 25px;
        }
        .title-area h1 {
          font-size: 2.2rem;
          font-weight: 900;
          margin: 0;
          color: #111827; /* Darker Gray */
        }
        .title-area p {
          color: #4B5563; /* Dark Gray */
          font-weight: 500;
          margin: 2px 0 0;
          font-size: 0.95rem;
        }
        .search-bar-v3 {
          background: #F3F4F6; /* Light Gray */
          padding: 10px 20px;
          border-radius: 50px;
          display: flex;
          align-items: center;
          gap: 12px;
          width: 400px;
          margin-left: 20px;
        }
        .search-bar-v3 input {
          border: none;
          background: transparent;
          font-size: 0.95rem;
          width: 100%;
          color: #4B5563;
        }
        .search-bar-v3 input:focus { outline: none; }

        .dashboard-content-v3 {
          display: flex;
          flex-direction: column;
          gap: 20px;
          width: 100%;
        }

        .status-section-v3, .courses-section-v3 {
          background: #F3F4F6; /* Light Gray */
          border-radius: 16px;
          padding: 20px;
          width: 100%;
          box-sizing: border-box;
        }
        .status-section-v3 h2, .courses-section-v3 h2 {
          font-size: 1.4rem;
          font-weight: 800;
          margin: 0 0 15px;
          color: #111827;
        }

        .stats-grid-v3 {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 15px;
        }
        .stat-card-v3 {
          background: #E5E7EB; /* Slightly darker Light Gray */
          padding: 15px;
          border-radius: 12px;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }
        .stat-content {
          display: flex;
          flex-direction: column;
        }
        .stat-label {
          font-size: 0.9rem;
          font-weight: 700;
          color: #4B5563;
          margin-bottom: 4px;
        }
        .stat-value {
          font-size: 1.6rem;
          font-weight: 900;
          color: #111827;
        }
        .stat-sub {
          font-size: 0.8rem;
          color: #6B7280;
          font-weight: 600;
        }

        .section-header-v3 {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
        }
        .course-icon-v3 {
          width: 45px;
          height: 45px;
          background: #1E40AF;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .tabs-v3 {
          display: flex;
          gap: 8px;
        }
        .tab-btn-v3 {
          padding: 6px 20px;
          border-radius: 8px;
          border: none;
          font-weight: 700;
          font-size: 0.95rem;
          cursor: pointer;
          background: #E5E7EB;
          color: #4B5563;
          transition: all 0.2s;
        }
        .tab-btn-v3.active {
          background: #1E40AF; /* Blue */
          color: #FFFFFF;
        }
        .tab-btn-v3:not(.active):hover {
          background: #D1D5DB;
        }
        .tab-btn-v3.completed.active {
          background: #059669; /* Green */
          color: #FFFFFF;
        }

        .course-list-v3 {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .course-row-v3 {
          background: #E5E7EB;
          padding: 12px 20px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          cursor: pointer;
          transition: background 0.2s;
        }
        .course-row-v3:hover {
          background: #D1D5DB;
        }
        .course-info-group {
          display: flex;
          align-items: center;
          gap: 15px;
          flex: 1.5;
        }
        .course-icon-v3 {
          width: 42px;
          height: 42px;
          background: #1E40AF;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 6px rgba(30, 64, 175, 0.3);
        }
        .course-meta-v3 h4 {
          margin: 0;
          font-size: 1rem;
          font-weight: 700;
          color: #111827;
        }
        .course-meta-v3 p {
          margin: 0;
          font-size: 0.8rem;
          color: #4B5563;
          font-weight: 600;
        }
        .course-details-row {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 2px;
        }
        .dot-separator {
          color: #9CA3AF;
          font-size: 0.8rem;
        }
        .student-count {
          margin: 0;
          font-size: 0.8rem;
          color: #6B7280;
          font-weight: 500;
        }
        .progress-info-v3 {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 2px;
          flex: 1;
        }
        .percentage-text-v3 {
          font-weight: 800;
          font-size: 0.95rem;
          color: #111827;
        }
        .activities-text-v3 {
          font-size: 0.8rem;
          color: #4B5563;
          font-weight: 600;
        }
        .completion-tag-v3 {
          display: flex;
          align-items: center;
          gap: 6px;
          font-weight: 800;
          font-size: 0.95rem;
          color: #111827;
          min-width: 70px;
          justify-content: flex-end;
          margin-left: 20px;
        }
      `}</style>
    </div>
  );
};

export default Dashboard;
