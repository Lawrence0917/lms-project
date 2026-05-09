import { useState, useEffect, lazy, Suspense } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'

// Lazy load components
const Dashboard = lazy(() => import('./components/Dashboard'))
const Login = lazy(() => import('./components/Login'))
const CourseDetails = lazy(() => import('./components/CourseDetails'))
const LogoutModal = lazy(() => import('./components/LogoutModal'))
const Courses = lazy(() => import('./components/Courses'))
const Calendar = lazy(() => import('./components/Calendar'))
const Tasks = lazy(() => import('./components/Tasks'))
const InstructorDashboard = lazy(() => import('./components/InstructorDashboard'))
const AdminDashboard = lazy(() => import('./components/AdminDashboard'))
const UserManagement = lazy(() => import('./components/UserManagement'))
const CourseManagement = lazy(() => import('./components/CourseManagement'))
const CourseAnalytics = lazy(() => import('./components/CourseAnalytics'))
const CourseAssignments = lazy(() => import('./components/CourseAssignments'))
const Settings = lazy(() => import('./components/Settings'))
const AssignmentDetails = lazy(() => import('./components/AssignmentDetails'))

import './App.css'

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogoutClick = () => {
    setShowLogoutModal(true);
  };

  const handleConfirmLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setShowLogoutModal(false);
  };

  const handleCancelLogout = () => {
    setShowLogoutModal(false);
  };

  if (loading) return <div className="loading-screen">Loading application...</div>;

  const isAdmin = user && (user.role_id === 1 || user.fld_role === 1);
  const isInstructor = user && (user.role_id === 2 || user.fld_role === 2);
  const isAdminOrInstructor = isAdmin || isInstructor;

  return (
    <Router>
      <div className="app-container">
        {user && <Sidebar student={user} onLogout={handleLogoutClick} />}
        <main className="main-content">
          <Suspense fallback={<div className="loading-screen">Loading...</div>}>
            <Routes>
              <Route 
                path="/login" 
                element={!user ? <Login onLogin={handleLogin} /> : <Navigate to="/" />} 
              />
              <Route 
                path="/" 
                element={user ? (
                  isAdmin ? <AdminDashboard /> : 
                  isInstructor ? <InstructorDashboard /> : 
                  <Dashboard />
                ) : <Navigate to="/login" />} 
              />
              <Route 
              path="/course/:id" 
              element={user ? <CourseDetails /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/assignment/:id" 
              element={user ? <AssignmentDetails /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/courses" 
              element={user ? <Courses /> : <Navigate to="/login" />} 
            />
              <Route 
                path="/calendar" 
                element={user ? <Calendar /> : <Navigate to="/login" />} 
              />
              <Route 
                path="/tasks" 
                element={user ? <Tasks /> : <Navigate to="/login" />} 
              />
              <Route 
                path="/admin/users" 
                element={isAdminOrInstructor ? <UserManagement /> : <Navigate to="/" />} 
              />
              <Route 
                path="/admin/courses" 
                element={isAdminOrInstructor ? <CourseManagement /> : <Navigate to="/" />} 
              />
              <Route 
                path="/admin/course/:courseId/assignments" 
                element={isAdminOrInstructor ? <CourseAssignments /> : <Navigate to="/" />} 
              />
              <Route 
                path="/admin/analytics" 
                element={isAdmin ? <CourseAnalytics /> : <Navigate to="/" />} 
              />
              <Route 
                path="/settings" 
                element={user ? <Settings /> : <Navigate to="/login" />} 
              />
            </Routes>
          </Suspense>
        </main>
        {showLogoutModal && (
          <Suspense fallback={null}>
            <LogoutModal 
              onConfirm={handleConfirmLogout} 
              onCancel={handleCancelLogout} 
            />
          </Suspense>
        )}
      </div>
    </Router>
  )
}

export default App
