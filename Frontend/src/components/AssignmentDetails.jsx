import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';
import { 
  ArrowLeft, 
  Clock, 
  Calendar, 
  FileText, 
  BookOpen, 
  Upload, 
  CheckCircle, 
  Edit3,
  X,
  Plus,
  Send,
  Download,
  ExternalLink,
  Search as SearchIcon,
  User
} from 'lucide-react';

const AssignmentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [comment, setComment] = useState('');

  const fetchAssignmentDetails = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE_URL}/assignments/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.status === 'success') {
        setAssignment(response.data.data);
      } else {
        setError(response.data.message || 'Failed to fetch assignment details');
      }
    } catch (err) {
      console.error('Error fetching assignment details:', err);
      setError('An error occurred while fetching data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignmentDetails();
  }, [id]);

  const handleFileClick = () => {
    fileInputRef.current.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmitWork = async () => {
    if (!selectedFile && !isSubmitted) {
      alert('Please select a file to submit');
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('assignment_id', id);
      if (selectedFile) {
        formData.append('file', selectedFile);
      }

      const response = await axios.post(`${API_BASE_URL}/assignments/submit`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.status === 'success') {
        setSelectedFile(null);
        fetchAssignmentDetails();
      } else {
        alert('Error: ' + response.data.message);
      }
    } catch (err) {
      console.error('Error submitting assignment:', err);
      alert('Failed to submit assignment');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading-screen">Loading assignment details...</div>;
  if (error) return <div className="error-screen">{error}</div>;
  if (!assignment) return <div className="error-screen">Assignment not found</div>;

  const isSubmitted = assignment.submission_status === 'submitted' || assignment.submission_status === 'graded';

  return (
    <div className="assignment-portal-v6">
      <div className="portal-hero-v6">
        <div className="hero-content-v6">
          <button className="back-link-v6" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} /> Back to Tasks
          </button>
          <div className="hero-main-v6">
            <div className="title-block-v6">
              <div className="course-badge-v6">{assignment.course_name}</div>
              <h1>{assignment.title}</h1>
            </div>
            <div className="hero-stats-v6">
              <div className="hero-stat-v6">
                <Clock size={18} />
                <div>
                  <label>Due Date</label>
                  <p>{new Date(assignment.due_date).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                </div>
              </div>
              <div className="hero-stat-v6">
                <User size={18} />
                <div>
                  <label>Instructor</label>
                  <p>{assignment.instructor_name || 'Prof. Alexander'}</p>
                </div>
              </div>
              <div className={`status-pill-v6 ${isSubmitted ? 'done' : 'pending'}`}>
                {isSubmitted ? 'Submitted' : 'Pending'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="portal-body-v6">
        <main className="portal-main-v6">
          <section className="portal-section-v6">
            <div className="section-header-v6">
              <FileText size={20} />
              <h2>Learning Objectives & Instructions</h2>
            </div>
            <div className="instructions-card-v6">
              <div className="instructions-text-v6">
                {assignment.description || 'Please follow the provided guidelines for this assignment.'}
              </div>
            </div>
          </section>

          <section className="portal-section-v6">
            <div className="section-header-v6">
              <Plus size={20} />
              <h2>Resource Materials</h2>
            </div>
            <div className="attachments-grid-v6">
              {assignment.file_path ? (
                <div className="resource-card-v6">
                  <div className={`resource-icon-v6 ${assignment.file_path.split('.').pop()}`}>
                    {assignment.file_path.split('.').pop().toUpperCase()}
                  </div>
                  <div className="resource-info-v6">
                    <span className="resource-name-v6">{assignment.file_path.split('/').pop()}</span>
                    <span className="resource-meta-v6">Assignment Resource</span>
                  </div>
                  <a 
                    href={`${API_BASE_URL.replace('/api', '')}/${assignment.file_path}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="download-icon-v6"
                    title="View Resource"
                  >
                    <ExternalLink size={16} />
                  </a>
                  <a 
                    href={`${API_BASE_URL.replace('/api', '')}/${assignment.file_path}`} 
                    download
                    className="download-icon-v6"
                    title="Download Resource"
                  >
                    <Download size={16} />
                  </a>
                </div>
              ) : (
                <p className="no-resources-v6">No additional resources provided for this assignment.</p>
              )}
            </div>
          </section>

          <section className="portal-section-v6">
            <div className="section-header-v6">
              <Send size={20} />
              <h2>Discussion</h2>
            </div>
            <div className="discussion-card-v6">
              <div className="comments-list-v6">
                <p className="no-comments-v6">No discussion started yet.</p>
              </div>
              <div className="comment-input-wrapper-v6">
                <input 
                  type="text" 
                  placeholder="Ask a question or leave a comment..." 
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <button className="comment-send-v6" disabled={!comment.trim()}>
                  <Send size={18} />
                </button>
              </div>
            </div>
          </section>
        </main>

        <aside className="portal-aside-v6">
          <div className="workspace-card-v6">
            <h3>Submission Workspace</h3>
            <p className="workspace-desc-v6">Upload your final documents here for grading.</p>
            
            <div className="drop-zone-v6" onClick={handleFileClick}>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                style={{ display: 'none' }} 
              />
              {selectedFile ? (
                <div className="file-preview-v6">
                  <FileText size={32} color="#6366f1" />
                  <span className="file-preview-name-v6">{selectedFile.name}</span>
                  <button className="file-remove-v6" onClick={(e) => { e.stopPropagation(); removeSelectedFile(); }}>
                    <X size={14} />
                  </button>
                </div>
              ) : assignment.submitted_file ? (
                <div className="file-preview-v6 submitted">
                  <FileText size={32} color="#10b981" />
                  <div className="submitted-file-info">
                    <span className="file-preview-name-v6">{assignment.submitted_file.split('/').pop()}</span>
                    <span className="submitted-tag">Submitted</span>
                  </div>
                  <button className="file-remove-v6" onClick={(e) => { e.stopPropagation(); handleFileClick(); }}>
                    <Edit3 size={14} />
                  </button>
                </div>
              ) : (
                <div className="upload-prompt-v6">
                  <div className="upload-circle-v6">
                    <Upload size={24} />
                  </div>
                  <span>Select work file</span>
                </div>
              )}
            </div>

            <div className="workspace-actions-v6">
              <button 
                className={`primary-action-v6 ${isSubmitted ? 'resubmit' : ''}`}
                onClick={handleSubmitWork}
                disabled={submitting || (!selectedFile && !isSubmitted)}
              >
                {submitting ? 'Processing...' : isSubmitted ? 'Update Submission' : 'Submit for Grading'}
              </button>
              {isSubmitted && (
                <p className="last-submitted-v6">
                  Last submitted: {new Date(assignment.submitted_at).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>

      <style>{`
        .assignment-portal-v6 {
          background: #f8fafc;
          min-height: 100vh;
          font-family: 'Inter', sans-serif;
          color: #1e293b;
        }

        .portal-hero-v6 {
          background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%);
          padding: 60px 40px 100px;
          color: white;
        }

        .hero-content-v6 {
          max-width: 1100px;
          margin: 0 auto;
        }

        .back-link-v6 {
          background: rgba(255,255,255,0.1);
          border: none;
          color: rgba(255,255,255,0.8);
          padding: 8px 16px;
          border-radius: 20px;
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          font-size: 0.85rem;
          cursor: pointer;
          margin-bottom: 30px;
          transition: all 0.2s;
        }

        .back-link-v6:hover {
          background: rgba(255,255,255,0.2);
          color: white;
        }

        .course-badge-v6 {
          background: #6366f1;
          color: white;
          padding: 4px 12px;
          border-radius: 6px;
          font-size: 0.75rem;
          font-weight: 800;
          display: inline-block;
          margin-bottom: 12px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .title-block-v6 h1 {
          font-size: 2.5rem;
          font-weight: 900;
          margin: 0;
          letter-spacing: -0.02em;
          color: white;
        }

        .hero-stats-v6 {
          display: flex;
          align-items: center;
          gap: 40px;
          margin-top: 35px;
        }

        .hero-stat-v6 {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .hero-stat-v6 label {
          display: block;
          font-size: 0.7rem;
          color: rgba(255,255,255,0.6);
          text-transform: uppercase;
          font-weight: 700;
          letter-spacing: 0.05em;
        }

        .hero-stat-v6 p {
          margin: 0;
          font-size: 0.95rem;
          font-weight: 600;
        }

        .status-pill-v6 {
          padding: 6px 16px;
          border-radius: 30px;
          font-size: 0.85rem;
          font-weight: 700;
          background: rgba(255,255,255,0.1);
          border: 1px solid rgba(255,255,255,0.2);
        }

        .status-pill-v6.done {
          background: #10b981;
          border-color: #10b981;
        }

        .portal-body-v6 {
          max-width: 1100px;
          margin: -60px auto 0;
          padding: 0 20px 60px;
          display: grid;
          grid-template-columns: 1fr 340px;
          gap: 30px;
        }

        .portal-section-v6 {
          margin-bottom: 40px;
        }

        .section-header-v6 {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 15px;
          color: #475569;
        }

        .section-header-v6 h2 {
          font-size: 0.9rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin: 0;
        }

        .instructions-card-v6 {
          background: white;
          padding: 30px;
          border-radius: 16px;
          box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05);
          line-height: 1.7;
          font-size: 1.05rem;
          color: #334155;
        }

        .attachments-grid-v6 {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
          gap: 15px;
        }

        .resource-card-v6 {
          background: white;
          padding: 12px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          gap: 12px;
          border: 1px solid #e2e8f0;
          transition: all 0.2s;
        }

        .resource-card-v6:hover {
          border-color: #6366f1;
          transform: translateY(-2px);
          box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
        }

        .resource-icon-v6 {
          width: 40px;
          height: 40px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.6rem;
          font-weight: 900;
          color: white;
        }

        .resource-icon-v6.docx { background: #3b82f6; }

        .resource-info-v6 {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .resource-name-v6 {
          font-size: 0.85rem;
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .resource-meta-v6 {
          font-size: 0.7rem;
          color: #94a3b8;
        }

        .download-icon-v6 {
          background: none;
          border: none;
          color: #64748b;
          cursor: pointer;
          padding: 8px;
        }

        .discussion-card-v6 {
          background: white;
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05);
        }

        .no-comments-v6 {
          text-align: center;
          padding: 20px;
          color: #94a3b8;
          font-size: 0.9rem;
        }

        .comment-input-wrapper-v6 {
          display: flex;
          gap: 12px;
          background: #f1f5f9;
          padding: 8px 8px 8px 20px;
          border-radius: 30px;
          margin-top: 15px;
        }

        .comment-input-wrapper-v6 input {
          flex: 1;
          background: none;
          border: none;
          outline: none;
          font-size: 0.9rem;
        }

        .comment-send-v6 {
          width: 36px;
          height: 36px;
          background: #1e1b4b;
          color: white;
          border: none;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }

        .comment-send-v6:disabled { opacity: 0.3; }

        .workspace-card-v6 {
          background: white;
          padding: 25px;
          border-radius: 20px;
          box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1);
          position: sticky;
          top: 20px;
        }

        .workspace-card-v6 h3 {
          margin: 0 0 8px;
          font-size: 1.1rem;
          font-weight: 800;
        }

        .workspace-desc-v6 {
          font-size: 0.85rem;
          color: #64748b;
          margin-bottom: 25px;
        }

        .drop-zone-v6 {
          border: 2px dashed #cbd5e1;
          border-radius: 12px;
          padding: 30px 20px;
          text-align: center;
          cursor: pointer;
          transition: all 0.2s;
          margin-bottom: 25px;
        }

        .drop-zone-v6:hover {
          border-color: #6366f1;
          background: #f5f3ff;
        }

        .upload-circle-v6 {
          width: 48px;
          height: 48px;
          background: #eef2ff;
          color: #6366f1;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 10px;
        }

        .upload-prompt-v6 span {
          font-size: 0.85rem;
          font-weight: 600;
          color: #475569;
        }

        .file-preview-v6 {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          position: relative;
        }

        .file-preview-name-v6 {
          font-size: 0.85rem;
          font-weight: 600;
          color: #6366f1;
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .file-remove-v6 {
          position: absolute;
          top: -10px;
          right: -10px;
          background: #ef4444;
          color: white;
          border: none;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }

        .primary-action-v6 {
          width: 100%;
          padding: 14px;
          background: #6366f1;
          color: white;
          border: none;
          border-radius: 10px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 4px 6px -1px rgba(99, 102, 241, 0.4);
        }

        .primary-action-v6:hover {
          background: #4f46e5;
          transform: translateY(-2px);
          box-shadow: 0 10px 15px -3px rgba(99, 102, 241, 0.4);
        }

        .primary-action-v6.resubmit {
          background: #10b981;
          box-shadow: 0 4px 6px -1px rgba(16, 185, 129, 0.4);
        }

        .primary-action-v6:disabled {
          background: #94a3b8;
          box-shadow: none;
          cursor: not-allowed;
          transform: none;
        }

        .last-submitted-v6 {
          text-align: center;
          font-size: 0.75rem;
          color: #94a3b8;
          margin-top: 15px;
          font-weight: 500;
        }

        @media (max-width: 900px) {
          .portal-body-v6 {
            grid-template-columns: 1fr;
          }
          .portal-aside-v6 {
            order: -1;
          }
          .workspace-card-v6 {
            position: static;
          }
        }
      `}</style>
    </div>
  );
};

export default AssignmentDetails;
