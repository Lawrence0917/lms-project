import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config';
import { Lock, User, LogIn, Eye, EyeOff, UserPlus, Mail, GraduationCap, Users, ShieldCheck, Phone } from 'lucide-react';
import './Login.css';

const Login = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [isChangePassword, setIsChangePassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState(3); // 3 = Student, 2 = Instructor, 1 = Admin
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [credentials, setCredentials] = useState({
    username: '',
    password: '',
    confirm_password: '',
    full_name: '',
    email: '',
    phone_number: '',
    new_password: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setCredentials({ ...credentials, [e.target.name]: e.target.value });
  };

  const handleModeToggle = (mode) => {
    setIsLogin(mode === 'login');
    setIsChangePassword(mode === 'changePassword');
    setError('');
    setSuccess('');
    setCredentials({
      username: '',
      password: '',
      confirm_password: '',
      full_name: '',
      email: '',
      phone_number: '',
      new_password: ''
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (!isLogin && !isChangePassword && credentials.password !== credentials.confirm_password) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (isChangePassword && credentials.new_password !== credentials.confirm_password) {
      setError('New passwords do not match');
      setLoading(false);
      return;
    }

    let endpoint = 'auth/login';
    let payload = {};

    if (isChangePassword) {
      endpoint = 'auth/change-password';
      payload = {
        username: credentials.username,
        new_password: credentials.new_password
      };
    } else if (isLogin) {
      endpoint = 'auth/login';
      payload = { username: credentials.username, password: credentials.password };
    } else {
      endpoint = 'auth/register';
      payload = { 
        username: credentials.username, 
        password: credentials.password, 
        full_name: credentials.full_name, 
        email: credentials.email,
        phone_number: credentials.phone_number,
        role_id: selectedRole
      };
    }

    try {
      const response = await axios.post(`${API_BASE_URL}/${endpoint}`, payload);
      
      if (response.data.status === 'success') {
        if (isLogin && !isChangePassword) {
          localStorage.setItem('token', response.data.token);
          localStorage.setItem('user', JSON.stringify(response.data.data));
          onLogin(response.data.data);
          navigate('/');
        } else if (isChangePassword) {
          setSuccess('Password updated successfully! You can now log in.');
          handleModeToggle('login');
        } else {
          setSuccess('Registration successful! You can now log in.');
          handleModeToggle('login');
        }
      } else {
        setError(response.data.message || `${isLogin ? 'Login' : 'Action'} failed`);
      }
    } catch (err) {
      setError(err.response?.data?.message || `An error occurred. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="logo-circle">
            {isChangePassword ? <Lock size={32} color="#1E40AF" /> : 
             isLogin ? <LogIn size={32} color="#1E40AF" /> : 
             <UserPlus size={32} color="#1E40AF" />}
          </div>
          <h1>
            {isChangePassword ? 'Reset Password' : 
             isLogin ? 'Welcome Back' : 
             'Create Account'}
          </h1>
          <p>
            {isChangePassword ? 'Securely update your account credentials' :
             isLogin ? 'Sign in to continue your learning journey' : 
             'Join our learning community today'}
          </p>
        </div>

        {!isLogin && !isChangePassword && (
          <div className="role-selector">
            <button 
              className={`role-tab ${selectedRole === 3 ? 'active' : ''}`}
              onClick={() => setSelectedRole(3)}
              type="button"
            >
              <GraduationCap size={18} />
              Student
            </button>
            <button 
              className={`role-tab ${selectedRole === 2 ? 'active' : ''}`}
              onClick={() => setSelectedRole(2)}
              type="button"
            >
              <Users size={18} />
              Instructor
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {error && <div className="error-msg">{error}</div>}
          {success && <div className="success-msg">{success}</div>}
          
          {!isLogin && !isChangePassword && (
            <>
              <div className="input-group">
                <User size={20} className="input-icon" />
                <input
                  type="text"
                  name="full_name"
                  placeholder="Full Name"
                  value={credentials.full_name}
                  onChange={handleChange}
                  required={!isLogin && !isChangePassword}
                />
              </div>
              <div className="input-group">
                <Mail size={20} className="input-icon" />
                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={credentials.email}
                  onChange={handleChange}
                  required={!isLogin && !isChangePassword}
                />
              </div>
              <div className="input-group">
                <Phone size={20} className="input-icon" />
                <input
                  type="tel"
                  name="phone_number"
                  placeholder="Phone Number"
                  value={credentials.phone_number}
                  onChange={handleChange}
                  required={!isLogin && !isChangePassword}
                />
              </div>
            </>
          )}

          <div className="input-group">
            <User size={20} className="input-icon" />
            <input
              type="text"
              name="username"
              placeholder="Username"
              value={credentials.username}
              onChange={handleChange}
              required
            />
          </div>

          {isChangePassword ? (
            <>
              <div className="input-group">
                <Lock size={20} className="input-icon" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="new_password"
                  placeholder="New Password"
                  value={credentials.new_password}
                  onChange={handleChange}
                  required
                />
                <div 
                  className="eye-icon" 
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </div>
              </div>
              <div className="input-group">
                <Lock size={20} className="input-icon" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirm_password"
                  placeholder="Confirm New Password"
                  value={credentials.confirm_password}
                  onChange={handleChange}
                  required
                />
                <div 
                  className="eye-icon" 
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="input-group">
                <Lock size={20} className="input-icon" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Password"
                  value={credentials.password}
                  onChange={handleChange}
                  required
                />
                <div 
                  className="eye-icon" 
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </div>
              </div>
              
              {isLogin && (
                <div className="forgot-password-wrapper">
                  <span className="forgot-password-link" onClick={() => handleModeToggle('changePassword')}>
                    Forgot or Change Password?
                  </span>
                </div>
              )}

              {!isLogin && (
                <div className="input-group">
                  <Lock size={20} className="input-icon" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirm_password"
                    placeholder="Re-enter Password"
                    value={credentials.confirm_password}
                    onChange={handleChange}
                    required={!isLogin}
                  />
                  <div 
                    className="eye-icon" 
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </div>
                </div>
              )}
            </>
          )}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? 
              (isChangePassword ? 'Updating...' : isLogin ? 'Signing in...' : 'Registering...') : 
              (isChangePassword ? 'Update Password' : isLogin ? 'Sign In' : 'Register')}
          </button>
        </form>

        <div className="toggle-mode">
          {isChangePassword ? (
            <p>Back to <span onClick={() => handleModeToggle('login')}>Login</span></p>
          ) : isLogin ? (
            <p>Don't have an account? <span onClick={() => handleModeToggle('register')}>Register here</span></p>
          ) : (
            <p>Already have an account? <span onClick={() => handleModeToggle('login')}>Login here</span></p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
