import React from 'react';
import TogglCalendarView from './Components/TogglCalendarView';
import ErrorBoundary from './Components/ErrorBoundary';
import './App.css';

function App() {
  return (
    <ErrorBoundary>
      <div className="app">
        <TogglCalendarView />
      </div>
    </ErrorBoundary>
  );
}

export default App;
