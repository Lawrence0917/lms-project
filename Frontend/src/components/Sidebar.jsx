import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  BookOpen, 
  Calendar as CalendarIcon, 
  CheckSquare, 
  LogOut, 
  Users, 
  Settings,
  ShieldCheck,
  BarChart3
} from 'lucide-react';
import './Sidebar.css';

const Sidebar = ({ student, onLogout }) => {
  const location = useLocation();
  const navigate = useNavigate();

  // Role IDs: 1 = Admin, 2 = Instructor, 3 = Student
  const isAdmin = student.role_id === 1 || student.fld_role === 1;
  const isInstructor = student.role_id === 2 || student.fld_role === 2;

  const menuItems = [
    { icon: <LayoutDashboard size={20} />, label: 'Dashboard', path: '/' },
  ];

  if (isAdmin || isInstructor) {
    menuItems.push(
      { icon: <Users size={20} />, label: 'User Management', path: '/admin/users' }
    );

    if (isAdmin) {
      menuItems.push({ icon: <BarChart3 size={20} />, label: 'Course Analytics', path: '/admin/analytics' });
    } else {
      menuItems.push({ icon: <BookOpen size={20} />, label: 'Course Management', path: '/admin/courses' });
    }

    menuItems.push({ icon: <Settings size={20} />, label: 'Settings', path: '/settings' });
  } else {
    menuItems.push(
      { icon: <BookOpen size={20} />, label: 'Courses', path: '/courses' },
      { icon: <CalendarIcon size={20} />, label: 'Calendar', path: '/calendar' },
      { icon: <CheckSquare size={20} />, label: 'Task', path: '/tasks' }
    );
  }

  return (
    <div className="sidebar">
      <div className="profile-section">
        <img src={student.avatar || 'https://i.pravatar.cc/150?u=student'} alt="Profile" className="profile-img" />
        <h3>{student.name || student.fld_name || student.username || 'User'}</h3>
        <p className="role-badge">
          {isAdmin ? <ShieldCheck size={12} /> : null}
          {isAdmin ? 'Admin' : isInstructor ? 'Instructor' : 'Student'}
        </p>
      </div>

      <nav className="nav-menu">
        {menuItems.map((item, index) => (
          <div 
            key={index} 
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            {item.icon}
            <span>{item.label}</span>
          </div>
        ))}
      </nav>

      <div className="logout-section" onClick={onLogout}>
        <div className="nav-item">
          <LogOut size={20} />
          <span>Log-out</span>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
