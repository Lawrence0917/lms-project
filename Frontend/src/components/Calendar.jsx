import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, BookOpen } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import API_BASE_URL from '../config';

const Calendar = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const { data: assignments = [] } = useQuery({
    queryKey: ['assignments'],
    queryFn: async () => {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE_URL}/assignments`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data.data || [];
    }
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const prevMonthDays = Array.from({ length: firstDayOfMonth }, (_, i) => ({
    day: daysInPrevMonth - firstDayOfMonth + i + 1,
    muted: true,
    month: month - 1
  }));

  const currentMonthDays = Array.from({ length: daysInMonth }, (_, i) => ({
    day: i + 1,
    muted: false,
    month: month
  }));

  // Fill up to 42 cells (6 weeks)
  const remainingCells = 42 - (prevMonthDays.length + currentMonthDays.length);
  const nextMonthDays = Array.from({ length: remainingCells }, (_, i) => ({
    day: i + 1,
    muted: true,
    month: month + 1
  }));

  const allDays = [...prevMonthDays, ...currentMonthDays, ...nextMonthDays];

  const changeMonth = (offset) => {
    setCurrentDate(new Date(year, month + offset, 1));
  };

  const getEventsForDay = (day, isMuted) => {
    if (isMuted) return [];
    return assignments.filter(assignment => {
      const dueDate = new Date(assignment.due_date);
      return dueDate.getDate() === day && 
             dueDate.getMonth() === month && 
             dueDate.getFullYear() === year;
    });
  };

  const today = new Date();
  const isToday = (day, isMuted) => {
    return !isMuted && 
           day === today.getDate() && 
           month === today.getMonth() && 
           year === today.getFullYear();
  };

  return (
    <div className="calendar-view">
      <header className="view-header">
        <div className="title-section">
          <h1>Academic Calendar</h1>
          <p>Schedule of assignments and activities</p>
        </div>
        <div className="calendar-controls">
          <button className="icon-btn" onClick={() => changeMonth(-1)}><ChevronLeft size={20} /></button>
          <span className="current-date">
            {currentDate.toLocaleString('default', { month: 'long' })} {year}
          </span>
          <button className="icon-btn" onClick={() => changeMonth(1)}><ChevronRight size={20} /></button>
        </div>
      </header>

      <div className="calendar-card">
        <div className="calendar-grid">
          {days.map(day => (
            <div key={day} className="day-header">{day}</div>
          ))}
          {allDays.map((dayObj, i) => {
            const events = getEventsForDay(dayObj.day, dayObj.muted);
            return (
              <div 
                key={i} 
                className={`day-cell ${dayObj.muted ? 'muted' : ''} ${isToday(dayObj.day, dayObj.muted) ? 'today' : ''}`}
              >
                <span className="day-num">{dayObj.day}</span>
                <div className="events-container">
                  {events.map((event, idx) => (
                    <div key={idx} className="event-pill">
                      <div className="event-dot"></div>
                      <span className="event-title">{event.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        .calendar-view {
          display: flex;
          flex-direction: column;
          gap: 25px;
          padding: 10px;
        }
        .view-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
        }
        .title-section h1 {
          font-size: 2rem;
          font-weight: 800;
          color: #1e1b4b;
          margin: 0;
        }
        .title-section p {
          color: #64748b;
          margin: 5px 0 0;
          font-weight: 500;
        }
        .calendar-controls {
          display: flex;
          align-items: center;
          gap: 15px;
          background: white;
          padding: 10px 20px;
          border-radius: 14px;
          box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
          border: 1px solid #e2e8f0;
        }
        .current-date {
          font-weight: 700;
          color: #1e293b;
          min-width: 150px;
          text-align: center;
          font-size: 1.1rem;
        }
        .icon-btn {
          background: #f1f5f9;
          border: none;
          cursor: pointer;
          color: #475569;
          width: 36px;
          height: 36px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
        }
        .icon-btn:hover {
          background: #e2e8f0;
          color: #1e293b;
        }
        .calendar-card {
          background: white;
          border-radius: 24px;
          padding: 25px;
          box-shadow: 0 20px 25px -5px rgba(0,0,0,0.05);
          border: 1px solid #e2e8f0;
        }
        .calendar-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 1px;
          background: #e2e8f0;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          overflow: hidden;
        }
        .day-header {
          background: #f8fafc;
          padding: 15px;
          text-align: center;
          font-weight: 800;
          color: #64748b;
          font-size: 0.85rem;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .day-cell {
          background: white;
          min-height: 110px;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          transition: background 0.2s;
        }
        .day-cell:hover:not(.muted) {
          background: #f8fafc;
        }
        .day-cell.muted {
          background: #f1f5f9;
          color: #94a3b8;
        }
        .day-cell.today {
          background: #f5f3ff;
        }
        .day-cell.today .day-num {
          background: #6366f1;
          color: white;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          box-shadow: 0 4px 6px -1px rgba(99, 102, 241, 0.4);
        }
        .day-num {
          font-weight: 700;
          font-size: 0.95rem;
          color: #1e293b;
        }
        .events-container {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .event-pill {
          background: #eef2ff;
          border-left: 3px solid #6366f1;
          padding: 4px 8px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .event-dot {
          width: 6px;
          height: 6px;
          background: #6366f1;
          border-radius: 50%;
        }
        .event-title {
          font-size: 0.7rem;
          font-weight: 700;
          color: #3730a3;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      `}</style>
    </div>
  );
};

export default Calendar;
