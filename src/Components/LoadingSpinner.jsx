import React from 'react';

const LoadingSpinner = ({ size = 'medium', text = 'Loading...', overlay = false }) => {
  const sizeMap = {
    small: '16px',
    medium: '24px',
    large: '32px'
  };

  const spinnerStyle = {
    width: sizeMap[size],
    height: sizeMap[size],
    border: '2px solid rgba(78, 205, 196, 0.3)',
    borderTop: '2px solid #4ecdc4',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    display: 'inline-block'
  };

  const containerStyle = overlay ? {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.7)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999
  } : {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px'
  };

  return (
    <div style={containerStyle}>
      <div style={spinnerStyle} />
      {text && (
        <p style={{ 
          marginTop: '10px', 
          color: '#fff', 
          fontSize: '14px',
          textAlign: 'center'
        }}>
          {text}
        </p>
      )}
    </div>
  );
};

export default LoadingSpinner; 