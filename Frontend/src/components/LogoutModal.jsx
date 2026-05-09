import React from 'react';
import './LogoutModal.css';

const LogoutModal = ({ onConfirm, onCancel }) => {
  return (
    <div className="modal-overlay">
      <div className="logout-modal">
        <h3>Leaving LMS?</h3>
        <div className="modal-actions">
          <button className="btn-yes" onClick={onConfirm}>Yes</button>
          <button className="btn-cancel" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

export default LogoutModal;
