import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';
import { ArrowLeft, BookOpen, Clock, Users, PlayCircle, FileText, Download, ExternalLink } from 'lucide-react';
import './CourseDetails.css';

const CourseDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isInstructor, setIsInstructor] = useState(false);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    const fetchCourseData = async () => {
      try {
        const token = localStorage.getItem('token');
        const userStr = localStorage.getItem('user');
        const config = { headers: { Authorization: `Bearer ${token}` } };
        
        // Fetch course details
        const courseRes = await axios.get(`${API_BASE_URL}/courses/${id}`, config);
        const courseData = Array.isArray(courseRes.data) ? courseRes.data[0] : courseRes.data.data || courseRes.data;
        setCourse(courseData);

        // Check enrollment status if user is logged in
        if (userStr) {
          const user = JSON.parse(userStr);
          
          // Check if this user is the instructor of the course
          if (courseData && (courseData.instructor_id === (user.id || user.fld_acct_id))) {
            setIsInstructor(true);
            setIsEnrolled(false);
          } else {
            const enrollRes = await axios.get(`${API_BASE_URL}/enrollments`, {
              ...config,
              params: { student_id: user.id || user.fld_acct_id, course_id: id }
            });
            setIsEnrolled(enrollRes.data.enrolled);
          }
        }
      } catch (error) {
        console.error('Error fetching course data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCourseData();
  }, [id]);

  const handleEnroll = async () => {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      navigate('/login');
      return;
    }

    setEnrolling(true);
    try {
      const user = JSON.parse(userStr);
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_BASE_URL}/enrollments`, {
        student_id: user.id || user.fld_acct_id,
        course_id: id
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.status === 'success') {
        setIsEnrolled(true);
      } else {
        if (response.data.message?.includes('already enrolled')) {
          setIsEnrolled(true);
        } else {
          alert(response.data.message || 'Enrollment failed');
        }
      }
    } catch (error) {
      console.error('Enrollment error:', error);
      alert('Error during enrollment. Please try again.');
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) return <div className="loading">Loading course details...</div>;
  if (!course) return <div className="error">Course not found.</div>;

  return (
    <div className="course-details">
      <button className="back-btn" onClick={() => navigate(isInstructor ? '/admin/courses' : '/courses')}>
        <ArrowLeft size={20} /> Back to {isInstructor ? 'Course Management' : 'Courses'}
      </button>

      <div className="course-hero">
        <div className="hero-content">
          <span className="category-badge">Programming</span>
          <h1>{course.course_name || course.fld_course_name || course.title}</h1>
          <p className="instructor">by Prof. {course.instructor_name || 'System Instructor'}</p>
          
          <div className="course-meta-row">
            <div className="meta-item"><BookOpen size={18} /> {course.material_count || 0} Lessons</div>
            <div className="meta-item"><FileText size={18} /> {course.assignment_count || 0} Assignments</div>
            <div className="meta-item"><Users size={18} /> {course.student_count || 0} Students</div>
          </div>
        </div>
        <div className="hero-image">
          <div className="course-icon-hero">
            <BookOpen size={80} color="#FFFFFF" />
          </div>
        </div>
      </div>

      <div className="course-grid">
        <div className="course-main">
          <section className="description">
            <h3>Description</h3>
            <p>{course.course_description || course.description || 'No description provided for this course.'}</p>
          </section>

          <section className="materials">
            <h3>Course Materials</h3>
            {course.materials && course.materials.length > 0 ? (
              course.materials.map((material, idx) => (
                <div key={idx} className="lesson-item">
                  <div className="lesson-left">
                    <FileText size={20} color="#1E40AF" />
                    <span>{material.title || material}</span>
                  </div>
                  <div className="lesson-actions">
                    {material.file_path && (
                      <>
                        <a 
                          href={`${API_BASE_URL.replace('/api', '')}/${material.file_path}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="action-link view"
                        >
                          <ExternalLink size={16} /> View
                        </a>
                        <a 
                          href={`${API_BASE_URL.replace('/api', '')}/${material.file_path}`} 
                          download={material.title}
                          className="action-link download"
                        >
                          <Download size={16} /> Download
                        </a>
                      </>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="no-data-msg">No materials uploaded for this course.</div>
            )}
          </section>
        </div>

        <aside className="course-sidebar">
          <div className="enroll-card">
            <div className="price">Free</div>
            {isInstructor ? (
              <>
                <button className="enroll-btn primary" onClick={() => navigate('/admin/courses')}>Manage Course</button>
                <p className="enroll-sub">You are the instructor of this course</p>
              </>
            ) : isEnrolled ? (
              <>
                <button className="enroll-btn" onClick={() => navigate('/tasks')}>Continue Learning</button>
                <p className="enroll-sub">You are already enrolled in this course</p>
              </>
            ) : (
              <>
                <button 
                  className="enroll-btn primary" 
                  onClick={handleEnroll} 
                  disabled={enrolling}
                >
                  {enrolling ? 'Enrolling...' : 'Enroll Now'}
                </button>
                <p className="enroll-sub">Get lifetime access to this course</p>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default CourseDetails;
