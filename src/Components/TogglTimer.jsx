import React, { useState, useEffect, useRef } from "react";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";
import { InputNumber } from "primereact/inputnumber";
import { Tag } from "primereact/tag";
import "./TogglTimer.css";

const TogglTimer = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [time, setTime] = useState(0);
  const [description, setDescription] = useState("");
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedClient, setSelectedClient] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [billable, setBillable] = useState(false);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const intervalRef = useRef(null);

  // Mock data for projects and clients
  const projects = [
    { id: 1, name: "Website Redesign", client: "Acme Corp", color: "#ff6b6b" },
    { id: 2, name: "Mobile App Development", client: "TechStart", color: "#4ecdc4" },
    { id: 3, name: "Content Creation", client: "Marketing Pro", color: "#45b7d1" },
    { id: 4, name: "Bug Fixes", client: "Acme Corp", color: "#96ceb4" },
    { id: 5, name: "UI/UX Design", client: "Design Studio", color: "#feca57" }
  ];

  const clients = [
    { id: 1, name: "Acme Corp" },
    { id: 2, name: "TechStart" },
    { id: 3, name: "Marketing Pro" },
    { id: 4, name: "Design Studio" }
  ];

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTime(prevTime => prevTime + 1);
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning]);

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartStop = () => {
    if (isRunning) {
      setIsRunning(false);
    } else {
      setIsRunning(true);
    }
  };

  const handleStop = () => {
    setIsRunning(false);
    setTime(0);
    setDescription("");
  };

  const handleProjectSelect = (project) => {
    setSelectedProject(project);
    setSelectedClient(clients.find(client => client.id === project.client));
    setShowProjectDropdown(false);
  };

  const handleClientSelect = (client) => {
    setSelectedClient(client);
    setShowClientDropdown(false);
  };

  return (
    <div className="toggl-timer">
      {/* Header */}
      <div className="header">
        <div className="header-left">
          <h1 className="logo">toggl track</h1>
        </div>
        <div className="header-right">
          <Button icon="pi pi-user" className="p-button-text" />
          <Button icon="pi pi-cog" className="p-button-text" />
        </div>
      </div>

      {/* Main Timer Container */}
      <div className="timer-container">
        <div className="timer-card">
          {/* Timer Display */}
          <div className="timer-display">
            <div className="time">{formatTime(time)}</div>
            <div className="timer-controls">
              <Button
                icon={isRunning ? "pi pi-pause" : "pi pi-play"}
                className={`timer-button ${isRunning ? 'running' : ''}`}
                onClick={handleStartStop}
                size="large"
              />
              {isRunning && (
                <Button
                  icon="pi pi-stop"
                  className="stop-button"
                  onClick={handleStop}
                  size="large"
                />
              )}
            </div>
          </div>

          {/* Description Input */}
          <div className="description-section">
            <InputText
              placeholder="What are you working on?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="description-input"
            />
          </div>

          {/* Project and Client Selection */}
          <div className="project-section">
            <div className="project-selector">
              <div 
                className="project-dropdown"
                onClick={() => setShowProjectDropdown(!showProjectDropdown)}
              >
                {selectedProject ? (
                  <div className="selected-project">
                    <div 
                      className="project-color" 
                      style={{ backgroundColor: selectedProject.color }}
                    ></div>
                    <span>{selectedProject.name}</span>
                  </div>
                ) : (
                  <span className="placeholder">+ Add project</span>
                )}
                <i className="pi pi-chevron-down"></i>
              </div>
              
              {showProjectDropdown && (
                <div className="dropdown-menu">
                  {projects.map(project => (
                    <div 
                      key={project.id}
                      className="dropdown-item"
                      onClick={() => handleProjectSelect(project)}
                    >
                      <div 
                        className="project-color" 
                        style={{ backgroundColor: project.color }}
                      ></div>
                      <span>{project.name}</span>
                      <span className="client-name">{project.client}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="client-selector">
              <div 
                className="client-dropdown"
                onClick={() => setShowClientDropdown(!showClientDropdown)}
              >
                {selectedClient ? (
                  <span>{selectedClient.name}</span>
                ) : (
                  <span className="placeholder">+ Add client</span>
                )}
                <i className="pi pi-chevron-down"></i>
              </div>
              
              {showClientDropdown && (
                <div className="dropdown-menu">
                  {clients.map(client => (
                    <div 
                      key={client.id}
                      className="dropdown-item"
                      onClick={() => handleClientSelect(client)}
                    >
                      <span>{client.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Additional Options */}
          <div className="options-section">
            <div className="option-item">
              <Calendar
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.value)}
                dateFormat="mm/dd/yy"
                showIcon
                className="date-picker"
              />
            </div>
            
            <div className="option-item">
              <Button
                icon={billable ? "pi pi-dollar" : "pi pi-dollar"}
                className={`billable-button ${billable ? 'active' : ''}`}
                onClick={() => setBillable(!billable)}
                tooltip="Billable"
              />
            </div>

            <div className="option-item">
              <Button
                icon="pi pi-tag"
                className="p-button-text"
                tooltip="Add tags"
              />
            </div>
          </div>

          {/* Tags Display */}
          {billable && (
            <div className="tags-section">
              <Tag value="Billable" severity="success" />
            </div>
          )}
        </div>

        {/* Recent Entries */}
        <div className="recent-entries">
          <h3>Recent entries</h3>
          <div className="entry-list">
            <div className="entry-item">
              <div className="entry-time">1:23:45</div>
              <div className="entry-details">
                <div className="entry-description">Website redesign - Homepage layout</div>
                <div className="entry-project">
                  <div className="project-color" style={{ backgroundColor: "#ff6b6b" }}></div>
                  <span>Website Redesign</span>
                </div>
              </div>
            </div>
            
            <div className="entry-item">
              <div className="entry-time">0:45:30</div>
              <div className="entry-details">
                <div className="entry-description">Mobile app - User authentication</div>
                <div className="entry-project">
                  <div className="project-color" style={{ backgroundColor: "#4ecdc4" }}></div>
                  <span>Mobile App Development</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TogglTimer; 