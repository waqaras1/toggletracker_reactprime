import React, { useState, useRef, useEffect } from "react";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { ColorPicker } from "primereact/colorpicker";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { InputNumber } from "primereact/inputnumber";
import { Checkbox } from "primereact/checkbox";
import { Tooltip } from "primereact/tooltip";
import "primereact/resources/themes/lara-dark-indigo/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import "primeflex/primeflex.css";
import "./TogglCalendarView.css";
import { Calendar } from "primereact/calendar";

const daysOfWeek = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
// Replace the timeSlots array with 30-minute slots
const timeSlots = Array.from({ length: 24 * 2 }, (_, i) => {
  const hour = Math.floor(i / 2);
  const min = (i % 2) * 30;
  const ampm = hour < 12 ? 'AM' : 'PM';
  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  const label = `${displayHour}:${min.toString().padStart(2, '0')} ${ampm}`;
  return { hour, min, label };
});
const defaultColors = ["#4ecdc4", "#ff6b6b", "#feca57", "#45b7d1", "#96ceb4"];

function formatTime(seconds) {
  const h = Math.floor(seconds / 3600).toString().padStart(1, "0");
  const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function getMonday(d) {
  d = new Date(d);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
  return new Date(d.setDate(diff));
}

function getWeekNumber(d) {
  d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay()||7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(),0,1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1)/7);
  return weekNo;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// Mock events: each event has dayIdx (0=Mon), startHour, startMin, endHour, endMin, color, label
const mockEvents = [];

const TogglCalendarView = () => {
  // Sidebar expand/collapse state
  const [goalsOpen, setGoalsOpen] = useState(true);
  const [favoritesOpen, setFavoritesOpen] = useState(true);

  // Goals and Favorites state
  const [goals, setGoals] = useState(() => {
    const saved = localStorage.getItem('goals');
    return saved ? JSON.parse(saved) : [];
  });
  const [favorites, setFavorites] = useState(() => {
    const saved = localStorage.getItem('favorites');
    return saved ? JSON.parse(saved) : [];
  });
  const [showAddGoalDialog, setShowAddGoalDialog] = useState(false);
  const [showAddFavoriteDialog, setShowAddFavoriteDialog] = useState(false);
  const [newGoal, setNewGoal] = useState({ title: '', description: '', targetHours: 0, deadline: null });
  const [newFavorite, setNewFavorite] = useState({ title: '', description: '', color: defaultColors[0] });

  // Timer state
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const intervalRef = useRef(null);

  // Timer-to-calendar dialog state
  const [timerDialogOpen, setTimerDialogOpen] = useState(false);
  const [timerEventDay, setTimerEventDay] = useState(0);
  const [timerEventStart, setTimerEventStart] = useState(9);
  const [timerEventLabel, setTimerEventLabel] = useState("");
  const [timerEventColor, setTimerEventColor] = useState(defaultColors[0]);

  // Week navigation state
  const [weekStart, setWeekStart] = useState(getMonday(new Date()));
  const today = new Date();
  const weekNumber = getWeekNumber(weekStart);
  const weekLabel = isSameDay(getMonday(today), weekStart) ? `This week · W${weekNumber}` : `Week · W${weekNumber}`;
  const weekDates = daysOfWeek.map((_, idx) => addDays(weekStart, idx));

  // User events state
  const [userEvents, setUserEvents] = useState(() => {
    const saved = localStorage.getItem('userEvents');
    return saved ? JSON.parse(saved) : [];
  });
  const [addEvent, setAddEvent] = useState(null); // {dayIdx, startHour, endHour}
  const [eventLabel, setEventLabel] = useState("");
  const [eventColor, setEventColor] = useState(defaultColors[0]);
  const [eventRepeatWeekly, setEventRepeatWeekly] = useState(false);

  // Drag-to-select state
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState(null); // {dayIdx, hour}
  const [dragEnd, setDragEnd] = useState(null); // {dayIdx, hour}

  // Edit dialog state
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editEventIdx, setEditEventIdx] = useState(null);
  const [editEventLabel, setEditEventLabel] = useState("");
  const [editEventColor, setEditEventColor] = useState(defaultColors[0]);
  const [editEventRepeatWeekly, setEditEventRepeatWeekly] = useState(false);

  // Add these state variables for minute selection in add/edit forms
  const [eventStartMin, setEventStartMin] = useState(0);
  const [eventEndMin, setEventEndMin] = useState(0);
  const [editEventStartMin, setEditEventStartMin] = useState(0);
  const [editEventEndMin, setEditEventEndMin] = useState(0);

  // Add new state for project, tags, notes, and billable
  const [eventProject, setEventProject] = useState("");
  const [eventTags, setEventTags] = useState([]);
  const [eventNote, setEventNote] = useState("");
  const [eventBillable, setEventBillable] = useState(false);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [showTagInput, setShowTagInput] = useState(false);
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [showBillableInput, setShowBillableInput] = useState(false);

  // Example project and tag options
  const projectOptions = ["Personal", "Work", "Fitness", "Study"];
  const tagOptions = ["urgent", "routine", "health", "focus"];

  // Add state for time pickers in edit modal
  const [editEventStartTime, setEditEventStartTime] = useState(null);
  const [editEventEndTime, setEditEventEndTime] = useState(null);

  // Add a ref for each cell to get its bounding rect
  const cellRefs = useRef({});

  // Drag and drop state for moving events
  const [draggedEvent, setDraggedEvent] = useState(null);
  const [dragOverCell, setDragOverCell] = useState(null);
  const [isDraggingEvent, setIsDraggingEvent] = useState(false);

  // Add resize state for event resizing
  const [isResizingEvent, setIsResizingEvent] = useState(false);
  const [resizingEvent, setResizingEvent] = useState(null);
  const [resizeStartY, setResizeStartY] = useState(null);
  const [resizeCurrentY, setResizeCurrentY] = useState(null);
  const [resizePreviewHeight, setResizePreviewHeight] = useState(null);
  const [justFinishedResize, setJustFinishedResize] = useState(false);

  // Advanced calendar state
  const [weekSelectorOpen, setWeekSelectorOpen] = useState(false);
  const [selectedDateRange, setSelectedDateRange] = useState(null);
  const [customStartDate, setCustomStartDate] = useState(null);
  const [customEndDate, setCustomEndDate] = useState(null);
  const [calendarView, setCalendarView] = useState('week'); // 'week', 'month', 'custom'

  useEffect(() => {
    if (timerRunning) {
      intervalRef.current = setInterval(() => {
        setTimerSeconds((s) => s + 1);
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timerRunning]);

  // Persist user events to localStorage
  useEffect(() => {
    localStorage.setItem('userEvents', JSON.stringify(userEvents));
  }, [userEvents]);

  // Persist goals and favorites to localStorage
  useEffect(() => {
    localStorage.setItem('goals', JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem('favorites', JSON.stringify(favorites));
  }, [favorites]);

  // Close week selector when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (weekSelectorOpen && !event.target.closest('.toggl-week-selector-container')) {
        setWeekSelectorOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [weekSelectorOpen]);

  // Keyboard shortcuts for navigation
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') return;
      
      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          handlePrevWeek();
          break;
        case 'ArrowRight':
          event.preventDefault();
          handleNextWeek();
          break;
        case 't':
        case 'T':
          event.preventDefault();
          handleTodayClick();
          break;
        case 'w':
        case 'W':
          event.preventDefault();
          setCalendarView('week');
          break;
        case 'm':
        case 'M':
          event.preventDefault();
          setCalendarView('month');
          break;
        case 'l':
        case 'L':
          event.preventDefault();
          setCalendarView('list');
          break;
        // Resize shortcuts
        case 'Escape':
          if (isResizingEvent) {
            event.preventDefault();
            console.log('Escape pressed - canceling resize');
            setIsResizingEvent(false);
            setResizingEvent(null);
            setResizeStartY(null);
            setResizeCurrentY(null);
            setResizePreviewHeight(null);
            document.body.style.cursor = '';
            document.removeEventListener('mousemove', handleResizeMove);
            document.removeEventListener('mouseup', handleResizeEnd);
          }
          break;
        case 'Enter':
          if (isResizingEvent && resizingEvent) {
            event.preventDefault();
            console.log('Enter pressed - confirming resize');
            handleResizeEnd({ preventDefault: () => {}, stopPropagation: () => {} });
          }
          break;
        default:
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isResizingEvent, resizingEvent]);

  const handleTimerClick = () => {
    setTimerRunning((r) => !r);
  };

  const handleTimerDoubleClick = () => {
    setTimerRunning(false);
    setTimerSeconds(0);
  };

  const handlePrevWeek = () => {
    setWeekStart((prev) => addDays(prev, -7));
  };
  const handleNextWeek = () => {
    setWeekStart((prev) => addDays(prev, 7));
  };

  // For event block positioning
  const hourHeight = 32; // px, must match .toggl-calendar-row min-height

  // 2. Update cell mouse handlers to detect vertical position and set minute
  const cellHeight = 32; // px, must match .toggl-calendar-row min-height
  const getMinuteFromY = (e, cellRef) => {
    const rect = cellRef.current.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const quarter = Math.floor((y / cellHeight) * 4);
    return Math.max(0, Math.min(3, quarter)) * 15;
  };

  // Update handleCellMouseDown and handleCellClick to use mouse Y position
  const handleCellMouseDown = (dayIdx, hour, min, e, slotIndex) => {
    const cellKey = `${dayIdx}-${hour}-${min}`;
    const cellRef = cellRefs.current[cellKey];
    let selectedMin = min;
    if (cellRef && e) {
      const rect = cellRef.getBoundingClientRect();
      const y = e.clientY - rect.top;
      selectedMin = y < rect.height / 2 ? 0 : 30;
    }
    setDragging(true);
    setDragStart({ dayIdx, hour, min: selectedMin });
    setDragEnd({ dayIdx, hour, min: selectedMin });
    setEventStartMin(selectedMin);
    setEventEndMin(selectedMin);
  };
  const handleCellMouseEnter = (dayIdx, hour, min) => {
    if (dragging) {
      setDragEnd({ dayIdx, hour, min });
      setEventEndMin(min);
    }
  };
  const handleCellMouseUp = (dayIdx, hour, min) => {
    if (dragging && dragStart) {
      setDragging(false);
      // Only allow selection within the same day
      if (dragStart.dayIdx === dayIdx) {
        // Calculate start and end in minutes
        const startTotalMins = dragStart.hour * 60 + (dragStart.min || 0);
        const endTotalMins = hour * 60 + (min || 0);
        const minMins = Math.min(startTotalMins, endTotalMins);
        const maxMins = Math.max(startTotalMins, endTotalMins) + 30; // +30 to include the last cell
        const startHour = Math.floor(minMins / 60);
        const startMin = minMins % 60;
        const endHour = Math.floor(maxMins / 60);
        const endMin = maxMins % 60;
        setAddEvent({ dayIdx, startHour, endHour });
        setEventLabel("");
        setEventColor(defaultColors[Math.floor(Math.random() * defaultColors.length)]);
        setEventRepeatWeekly(false);
        setEventStartMin(startMin);
        setEventEndMin(endMin);
      }
      setDragStart(null);
      setDragEnd(null);
    }
  };
  // Simple click fallback
  const handleCellClick = (dayIdx, hour, min, e, slotIndex) => {
    const cellKey = `${dayIdx}-${hour}-${min}`;
    const cellRef = cellRefs.current[cellKey];
    let selectedMin = min;
    if (cellRef && e) {
      const rect = cellRef.getBoundingClientRect();
      const y = e.clientY - rect.top;
      selectedMin = y < rect.height / 2 ? 0 : 30;
    }
    if (!dragging) {
      setAddEvent({ dayIdx, startHour: hour, endHour: hour + (selectedMin === 0 ? 0 : 1) });
      setEventLabel("");
      setEventColor(defaultColors[Math.floor(Math.random() * defaultColors.length)]);
      setEventRepeatWeekly(false);
      setEventStartMin(selectedMin);
      setEventEndMin(selectedMin);
    }
  };

  // Handle add event form submit
  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!addEvent || !eventLabel.trim()) return;
    let startHour = addEvent.startHour;
    let endHour = Math.min(addEvent.endHour, 24);
    let startMin = eventStartMin;
    let endMin = eventEndMin;
    if (typeof startHour !== 'number' || typeof endHour !== 'number' || (endHour === startHour && endMin <= startMin) || endHour < startHour) return;
    const newEvent = {
      dayIdx: addEvent.dayIdx,
      startHour,
      startMin,
      endHour,
      endMin,
      color: eventColor,
      label: eventLabel,
      repeatWeekly: eventRepeatWeekly,
      project: eventProject,
      tags: eventTags,
      note: eventNote,
      billable: eventBillable,
      creationWeek: weekStart.toISOString(), // Store the week when event was created
    };
    console.log('Adding event:', newEvent);
    setUserEvents((prev) => [
      ...prev,
      newEvent,
    ]);
    setAddEvent(null);
    setEventLabel("");
    setEventRepeatWeekly(false);
    setEventStartMin(0);
    setEventEndMin(0);
    setEventProject("");
    setEventTags([]);
    setEventNote("");
    setEventBillable(false);
  };

  // Handle event block click (only for user events)
  const handleEventBlockClick = (event, idx, isUserEvent) => {
    if (!isUserEvent) return;
    setEditEventIdx(idx);
    setEditEventLabel(event.label);
    setEditEventColor(event.color);
    setEditEventRepeatWeekly(!!event.repeatWeekly);
    setEditEventStartMin(event.startMin);
    setEditEventEndMin(event.endMin);
    // Set time pickers
    const startDate = new Date();
    startDate.setHours(event.startHour, event.startMin || 0, 0, 0);
    const endDate = new Date();
    endDate.setHours(event.endHour, event.endMin || 0, 0, 0);
    setEditEventStartTime(startDate);
    setEditEventEndTime(endDate);
    setEditDialogOpen(true);
  };

  // Drag and drop handlers for moving events
  const handleEventDragStart = (event, eventIndex, isUserEvent) => {
    if (!isUserEvent) return; // Only allow dragging user events
    setDraggedEvent({ ...event, originalIndex: eventIndex });
    setIsDraggingEvent(true);
    
    // Set custom drag image
    const dragImage = new Image();
    dragImage.src = 'data:image/svg+xml;base64,' + btoa(`
      <svg width="200" height="60" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="60" fill="#232323" rx="10"/>
        <text x="10" y="25" fill="white" font-family="Inter, sans-serif" font-size="14" font-weight="600">${event.label}</text>
        <text x="10" y="45" fill="#e0e0e0" font-family="Inter, sans-serif" font-size="12">Moving event...</text>
      </svg>
    `);
    dragImage.onload = () => {
      // This will be used as the drag image
    };
  };

  // Add resize event handlers
  const handleResizeStart = (event, eventIndex, isUserEvent, e) => {
    console.log('Resize start called:', { event, eventIndex, isUserEvent });
    if (!isUserEvent) return; // Only allow resizing user events
    e.stopPropagation();
    e.preventDefault();
    
    // Haptic feedback for mobile devices
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
    
    // Prevent drag from starting when resizing
    e.target.setAttribute('data-resizing', 'true');
    
    // Clear any existing resize state
    setIsResizingEvent(false);
    setResizingEvent(null);
    setResizeStartY(null);
    setResizeCurrentY(null);
    setResizePreviewHeight(null);
    
    // Set new resize state
    setIsResizingEvent(true);
    setResizingEvent({ ...event, originalIndex: eventIndex });
    setResizeStartY(e.clientY);
    setResizeCurrentY(e.clientY);
    
    console.log('Resize state set:', { isResizingEvent: true, resizingEvent: event });
    
    // Remove any existing listeners first
    document.removeEventListener('mousemove', handleResizeMove);
    document.removeEventListener('mouseup', handleResizeEnd);
    
    // Add global mouse event listeners
    document.addEventListener('mousemove', handleResizeMove);
    document.addEventListener('mouseup', handleResizeEnd);
    
    // Add backup timeout to ensure resize completes
    const backupTimeout = setTimeout(() => {
      if (isResizingEvent && resizingEvent) {
        console.log('Backup timeout triggered - forcing resize end');
        handleResizeEnd({ preventDefault: () => {}, stopPropagation: () => {} });
      }
    }, 10000); // 10 second backup
    
    // Store timeout reference for cleanup
    window.resizeBackupTimeout = backupTimeout;
  };

  const handleResizeMove = (e) => {
    if (!isResizingEvent || !resizingEvent) {
      console.log('Resize move called but not in resize state');
      return;
    }
    
    // Prevent default to avoid any interference
    e.preventDefault();
    e.stopPropagation();
    
    setResizeCurrentY(e.clientY);
    
    // Add visual feedback by updating cursor
    document.body.style.cursor = 'ns-resize';
    
    // Calculate and show preview of new duration
    const deltaY = e.clientY - resizeStartY;
    const cellHeight = 60;
    const minutesPerCell = 30;
    const cellsMoved = Math.round(deltaY / cellHeight);
    const minutesToAdd = cellsMoved * minutesPerCell;
    
    const originalEndMins = resizingEvent.endHour * 60 + (resizingEvent.endMin || 0);
    const newEndMins = Math.max(
      originalEndMins + minutesToAdd,
      (resizingEvent.startHour * 60 + (resizingEvent.startMin || 0)) + 30
    );
    
    const maxEndMins = 24 * 60;
    const finalEndMins = Math.min(newEndMins, maxEndMins);
    
    // Check if we're near common time blocks (15, 30, 45, 60, 90, 120 minutes)
    const duration = finalEndMins - (resizingEvent.startHour * 60 + (resizingEvent.startMin || 0));
    const commonBlocks = [15, 30, 45, 60, 90, 120];
    const nearestBlock = commonBlocks.reduce((prev, curr) => 
      Math.abs(curr - duration) < Math.abs(prev - duration) ? curr : prev
    );
    
    // Show smart suggestion if we're close to a common block
    if (Math.abs(nearestBlock - duration) <= 15) {
      const suggestionElement = document.querySelector('.resize-suggestion');
      if (suggestionElement) {
        suggestionElement.textContent = `💡 Snap to ${Math.floor(nearestBlock / 60)}:${(nearestBlock % 60).toString().padStart(2, '0')}`;
        suggestionElement.style.display = 'block';
      }
    } else {
      const suggestionElement = document.querySelector('.resize-suggestion');
      if (suggestionElement) {
        suggestionElement.style.display = 'none';
      }
    }
    
    const newDuration = finalEndMins - (resizingEvent.startHour * 60 + (resizingEvent.startMin || 0));
    const hours = Math.floor(newDuration / 60);
    const minutes = newDuration % 60;
    
    // Calculate new height for preview
    const newCellsToSpan = Math.ceil(newDuration / 30);
    const newHeight = newCellsToSpan * 60;
    setResizePreviewHeight(newHeight);
    
    // Show duration preview in a tooltip or status
    const previewText = `${hours}:${minutes.toString().padStart(2, '0')}:00`;
    
    // Update the event block with preview (temporary)
    const eventElement = document.querySelector(`[data-event-id="${resizingEvent.originalIndex}"]`);
    if (eventElement) {
      const durationElement = eventElement.querySelector('.event-duration');
      if (durationElement) {
        durationElement.textContent = previewText;
        durationElement.style.color = '#4ecdc4';
      }
    }
    
    // Show resize progress indicator
    const originalDuration = (resizingEvent.endHour * 60 + (resizingEvent.endMin || 0)) - (resizingEvent.startHour * 60 + (resizingEvent.startMin || 0));
    const durationChange = newDuration - originalDuration;
    const changeText = durationChange > 0 ? `+${Math.floor(durationChange / 60)}:${(durationChange % 60).toString().padStart(2, '0')}` : `${Math.floor(durationChange / 60)}:${(durationChange % 60).toString().padStart(2, '0')}`;
    
    // Update resize indicator if it exists
    const resizeIndicator = eventElement?.querySelector('.resize-indicator');
    if (resizeIndicator) {
      resizeIndicator.textContent = `RESIZING ${changeText}`;
    }
  };

  const handleResizeEnd = (e) => {
    console.log('Resize end called with event:', e);
    
    if (!isResizingEvent || !resizingEvent) {
      console.log('Resize end called but not in resize state');
      return;
    }
    
    // Prevent default to avoid any interference
    e.preventDefault();
    e.stopPropagation();
    
    try {
      console.log('=== RESIZE END DEBUG ===');
      console.log('Resize state:', { isResizingEvent, resizingEvent });
      console.log('Mouse positions:', { resizeStartY, resizeCurrentY });
      
      // Calculate the new duration based on mouse movement
      const deltaY = resizeCurrentY - resizeStartY;
      const cellHeight = 60; // Height of each time cell in pixels
      const minutesPerCell = 30; // Each cell represents 30 minutes
      
      // Calculate how many cells the mouse moved
      const cellsMoved = Math.round(deltaY / cellHeight);
      const minutesToAdd = cellsMoved * minutesPerCell;
      
      // Ensure we have a minimum change (reduced threshold for better responsiveness)
      if (Math.abs(minutesToAdd) < 2) {
        console.log('Resize too small, ignoring');
        return;
      }
      
      console.log('Resize calculations:', { deltaY, cellHeight, minutesPerCell, cellsMoved, minutesToAdd });
      
      // Calculate new end time
      const originalEndMins = resizingEvent.endHour * 60 + (resizingEvent.endMin || 0);
      const newEndMins = Math.max(
        originalEndMins + minutesToAdd,
        (resizingEvent.startHour * 60 + (resizingEvent.startMin || 0)) + 30 // Minimum 30 minutes
      );
      
      // Ensure we don't exceed 24 hours
      const maxEndMins = 24 * 60;
      const finalEndMins = Math.min(newEndMins, maxEndMins);
      
      const newEndHour = Math.floor(finalEndMins / 60);
      const newEndMin = finalEndMins % 60;
      
      console.log('Time calculations:', {
        originalEndMins,
        newEndMins,
        finalEndMins,
        newEndHour,
        newEndMin
      });
      
            // Validate the new time is reasonable
      if (newEndHour < resizingEvent.startHour || 
          (newEndHour === resizingEvent.startHour && newEndMin <= (resizingEvent.startMin || 0))) {
        console.warn('Invalid resize: end time would be before start time');
        return;
      }
      
      // Update the event
      console.log('Resizing event:', resizingEvent);
      console.log('New end time:', { newEndHour, newEndMin });
      console.log('Original end time:', { endHour: resizingEvent.endHour, endMin: resizingEvent.endMin });
      
      setUserEvents(prev => {
        console.log('Before update - userEvents:', prev);
        console.log('Updating event at index:', resizingEvent.originalIndex);
        
        const updated = prev.map((ev, idx) => 
          idx === resizingEvent.originalIndex 
            ? { 
                ...ev, 
                endHour: newEndHour,
                endMin: newEndMin,
                // Add a timestamp to force re-render
                lastModified: Date.now()
                // Don't update creationWeek - keep the original week
              }
            : ev
        );
        
        console.log('After update - userEvents:', updated);
        console.log('Updated event:', updated[resizingEvent.originalIndex]);
        console.log('✅ RESIZE COMPLETED AUTOMATICALLY - No dialog needed');
        
        // Force a re-render by updating localStorage
        localStorage.setItem('userEvents', JSON.stringify(updated));
        
        return updated;
      });
      
      // Immediately clear resize state to prevent edit dialog
      setIsResizingEvent(false);
      setResizingEvent(null);
      setResizeStartY(null);
      setResizeCurrentY(null);
      setResizePreviewHeight(null);
      
      // Show success feedback
      const eventElement = document.querySelector(`[data-event-id="${resizingEvent.originalIndex}"]`);
      if (eventElement) {
        eventElement.style.animation = 'resize-success 0.5s ease-out';
        setTimeout(() => {
          eventElement.style.animation = '';
        }, 500);
        
        // Haptic feedback for successful resize
        if (navigator.vibrate) {
          navigator.vibrate([50, 50, 50]);
        }
        
        // Add a temporary success indicator
        const successIndicator = document.createElement('div');
        const durationChange = newEndMins - originalEndMins;
        const changeText = durationChange > 0 ? `+${Math.floor(durationChange / 60)}:${(durationChange % 60).toString().padStart(2, '0')}` : `${Math.floor(durationChange / 60)}:${(durationChange % 60).toString().padStart(2, '0')}`;
        
        successIndicator.textContent = `✅ Auto-resized to ${newEndHour}:${newEndMin.toString().padStart(2, '0')} (${changeText})`;
        successIndicator.style.cssText = `
          position: absolute;
          top: -30px;
          right: 0;
          background: rgba(78, 205, 196, 0.95);
          color: #000;
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: bold;
          z-index: 100;
          pointer-events: none;
          animation: fadeInOut 2s ease-in-out;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
        `;
        eventElement.appendChild(successIndicator);
        setTimeout(() => {
          if (successIndicator.parentNode) {
            successIndicator.parentNode.removeChild(successIndicator);
          }
        }, 2000);
      }
      
    } catch (error) {
      console.error('Error during resize:', error);
    } finally {
      console.log('Final cleanup of resize state');
      
      // Set flag to prevent click for a short time
      setJustFinishedResize(true);
      setTimeout(() => {
        setJustFinishedResize(false);
      }, 50); // Even shorter timeout for immediate response
      
      // Remove the resizing attribute
      if (e.target) {
        e.target.removeAttribute('data-resizing');
      }
      
      // Reset cursor
      document.body.style.cursor = '';
      
      // Remove global event listeners
      document.removeEventListener('mousemove', handleResizeMove);
      document.removeEventListener('mouseup', handleResizeEnd);
      
      // Clear backup timeout
      if (window.resizeBackupTimeout) {
        clearTimeout(window.resizeBackupTimeout);
        window.resizeBackupTimeout = null;
      }
    }
  };

  const handleEventDragEnd = () => {
    if (draggedEvent && dragOverCell) {
      // Calculate new start time based on drop location
      const newStartHour = dragOverCell.hour;
      const newStartMin = dragOverCell.min;
      
      // Calculate duration of the original event
      const originalDuration = (draggedEvent.endHour * 60 + (draggedEvent.endMin || 0)) - 
                              (draggedEvent.startHour * 60 + (draggedEvent.startMin || 0));
      
      // Calculate new end time
      const newEndTotalMins = newStartHour * 60 + newStartMin + originalDuration;
      const newEndHour = Math.floor(newEndTotalMins / 60);
      const newEndMin = newEndTotalMins % 60;

      // Check if the new time would extend beyond 24 hours
      if (newEndHour >= 24) {
        // Adjust to fit within the day
        const adjustedEndHour = 23;
        const adjustedEndMin = 59;
        const adjustedDuration = (adjustedEndHour * 60 + adjustedEndMin) - (newStartHour * 60 + newStartMin);
        
        // Update the event with adjusted times
        setUserEvents(prev => prev.map((ev, idx) => 
          idx === draggedEvent.originalIndex 
            ? { 
                ...ev, 
                dayIdx: dragOverCell.dayIdx,
                startHour: newStartHour, 
                startMin: newStartMin,
                endHour: adjustedEndHour,
                endMin: adjustedEndMin,
                creationWeek: weekStart.toISOString() // Update to current week when moved
              }
            : ev
        ));
      } else {
        // Update the event normally
        setUserEvents(prev => prev.map((ev, idx) => 
          idx === draggedEvent.originalIndex 
            ? { 
                ...ev, 
                dayIdx: dragOverCell.dayIdx,
                startHour: newStartHour, 
                startMin: newStartMin,
                endHour: newEndHour,
                endMin: newEndMin,
                creationWeek: weekStart.toISOString() // Update to current week when moved
              }
            : ev
        ));
      }
    }
    
    setDraggedEvent(null);
    setDragOverCell(null);
    setIsDraggingEvent(false);
  };

  const handleCellDragOver = (dayIdx, hour, min, e) => {
    e.preventDefault();
    if (isDraggingEvent && draggedEvent) {
      // Calculate the event's duration in minutes
      const eventDuration = (draggedEvent.endHour * 60 + (draggedEvent.endMin || 0)) - 
                           (draggedEvent.startHour * 60 + (draggedEvent.startMin || 0));
      
      // Calculate how many cells this event spans (each cell is 30 minutes)
      const cellsToSpan = Math.ceil(eventDuration / 30);
      
      // Store the drag over cell with duration information
      setDragOverCell({ 
        dayIdx, 
        hour, 
        min, 
        duration: eventDuration,
        cellsToSpan: cellsToSpan
      });
    }
  };

  const handleCellDrop = (dayIdx, hour, min, e) => {
    e.preventDefault();
    if (draggedEvent) {
      handleEventDragEnd();
    }
  };

  // Advanced calendar handlers
  const handleWeekSelectorClick = () => {
    setWeekSelectorOpen(!weekSelectorOpen);
  };

  const handleQuickWeekSelect = (type) => {
    let newWeekStart;
    const today = new Date();
    
    switch (type) {
      case 'thisWeek':
        newWeekStart = getMonday(today);
        break;
      case 'lastWeek':
        newWeekStart = addDays(getMonday(today), -7);
        break;
      case 'nextWeek':
        newWeekStart = addDays(getMonday(today), 7);
        break;
      case 'thisMonth':
        // Set to first week of current month
        const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        newWeekStart = getMonday(firstDayOfMonth);
        break;
      case 'lastMonth':
        // Set to first week of last month
        const firstDayOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        newWeekStart = getMonday(firstDayOfLastMonth);
        break;
      default:
        return;
    }
    
    setWeekStart(newWeekStart);
    setWeekSelectorOpen(false);
  };

  const handleCustomDateRange = () => {
    if (customStartDate && customEndDate) {
      setWeekStart(getMonday(customStartDate));
      setSelectedDateRange({ start: customStartDate, end: customEndDate });
      setWeekSelectorOpen(false);
    }
  };

  const handleTodayClick = () => {
    setWeekStart(getMonday(new Date()));
    setWeekSelectorOpen(false);
  };



  // Handle event edit submit
  const handleEditEvent = () => {
    if (!editEventStartTime || !editEventEndTime) return;
    const startHour = editEventStartTime.getHours();
    const startMin = editEventStartTime.getMinutes();
    const endHour = editEventEndTime.getHours();
    const endMin = editEventEndTime.getMinutes();
    setUserEvents((prev) =>
      prev.map((ev, idx) =>
        idx === editEventIdx ? { ...ev, label: editEventLabel, color: editEventColor, repeatWeekly: editEventRepeatWeekly, startHour, startMin, endHour, endMin } : ev
      )
    );
    setEditDialogOpen(false);
  };

  // Handle event delete
  const handleDeleteEvent = () => {
    setUserEvents((prev) => prev.filter((_, idx) => idx !== editEventIdx));
    setEditDialogOpen(false);
  };

  // Handle timer-to-calendar dialog open
  const handleOpenTimerDialog = () => {
    setTimerEventDay(0);
    setTimerEventStart(9);
    setTimerEventLabel("");
    setTimerEventColor(defaultColors[0]);
    setTimerDialogOpen(true);
  };

  // Handle timer-to-calendar add
  const handleAddTimerEvent = () => {
    if (!timerEventLabel.trim() || timerSeconds === 0) return;
    // Calculate end time based on timerSeconds
    const durationHours = Math.floor(timerSeconds / 3600);
    const durationMins = Math.floor((timerSeconds % 3600) / 60);
    let endHour = timerEventStart + durationHours;
    let endMin = durationMins;
    if (endMin >= 60) {
      endHour += Math.floor(endMin / 60);
      endMin = endMin % 60;
    }
    endHour = Math.min(endHour, 24);
    setUserEvents((prev) => [
      ...prev,
      {
        dayIdx: timerEventDay,
        startHour: timerEventStart,
        startMin: 0,
        endHour,
        endMin,
        color: timerEventColor,
        label: timerEventLabel,
        repeatWeekly: false, // Timer events are not recurring
        creationWeek: weekStart.toISOString(), // Store the week when event was created
      },
    ]);
    setTimerDialogOpen(false);
    setTimerRunning(false);
    setTimerSeconds(0);
  };

  // Goals handlers
  const handleAddGoal = () => {
    if (!newGoal.title.trim()) return;
    
    const goal = {
      id: Date.now(),
      title: newGoal.title,
      description: newGoal.description,
      targetHours: newGoal.targetHours,
      deadline: newGoal.deadline,
      createdAt: new Date().toISOString(),
      completed: false
    };
    
    setGoals(prev => [...prev, goal]);
    setNewGoal({ title: '', description: '', targetHours: 0, deadline: null });
    setShowAddGoalDialog(false);
  };

  const handleDeleteGoal = (goalId) => {
    setGoals(prev => prev.filter(goal => goal.id !== goalId));
  };

  const handleToggleGoal = (goalId) => {
    setGoals(prev => prev.map(goal => 
      goal.id === goalId ? { ...goal, completed: !goal.completed } : goal
    ));
  };

  // Favorites handlers
  const handleAddFavorite = () => {
    if (!newFavorite.title.trim()) return;
    
    const favorite = {
      id: Date.now(),
      title: newFavorite.title,
      description: newFavorite.description,
      color: newFavorite.color,
      createdAt: new Date().toISOString()
    };
    
    setFavorites(prev => [...prev, favorite]);
    setNewFavorite({ title: '', description: '', color: defaultColors[0] });
    setShowAddFavoriteDialog(false);
  };

  const handleDeleteFavorite = (favoriteId) => {
    setFavorites(prev => prev.filter(favorite => favorite.id !== favoriteId));
  };

  const handleUseFavorite = (favorite) => {
    setEventLabel(favorite.title);
    setEventColor(favorite.color);
    setAddEvent({ dayIdx: 0, startHour: 9, endHour: 10 });
  };



  // Helper function to check if an event belongs to the current week
  const isEventInCurrentWeek = (event) => {
    // For mock events, only show them on the current week (not when switching to other weeks)
    if (mockEvents.includes(event)) {
      const today = new Date();
      const currentWeekStart = getMonday(today);
      return isSameDay(weekStart, currentWeekStart);
    }
    
    // For user events, check if they belong to the current week
    if (event.repeatWeekly) {
      // Recurring events show on all weeks
      return true;
    }
    
    // For non-recurring events, check if they belong to the current week
    if (event.creationWeek) {
      const eventWeekStart = new Date(event.creationWeek);
      const currentWeekStart = weekStart;
      const isInWeek = isSameDay(eventWeekStart, currentWeekStart);
      console.log('Event filter check:', {
        event: event.label,
        eventWeekStart: eventWeekStart.toDateString(),
        currentWeekStart: currentWeekStart.toDateString(),
        isInWeek
      });
      return isInWeek;
    }
    
    // If no creation week is stored, don't show (better to be safe than show wrong events)
    console.log('Event has no creationWeek:', event.label);
    return false;
  };

  // Analytics calculations
  const calculateWeekStats = () => {
    const weekEvents = userEvents.filter(isEventInCurrentWeek);
    const totalMinutes = weekEvents.reduce((total, ev) => {
      const duration = (ev.endHour * 60 + (ev.endMin || 0)) - (ev.startHour * 60 + (ev.startMin || 0));
      return total + duration;
    }, 0);
    
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    
    return { hours, minutes, totalMinutes, eventCount: weekEvents.length };
  };

  const weekStats = calculateWeekStats();

  // For event block rendering (user + mock) - properly filtered by week
  const allEvents = [
    ...mockEvents,
    ...userEvents
  ].filter(isEventInCurrentWeek);
  
  // Debug: Show all events without filtering
  const allEventsDebug = [
    ...mockEvents,
    ...userEvents
  ];
  
  console.log('Event rendering debug:', {
    mockEvents: mockEvents.length,
    userEvents: userEvents.length,
    allEvents: allEvents.length,
    currentWeek: weekStart.toDateString()
  });

  // Update isCellHighlighted to consider both hour and minute
  const isCellHighlighted = (dayIdx, hour, min) => {
    if (!dragging || !dragStart || !dragEnd) return false;
    if (dragStart.dayIdx !== dayIdx) return false;
    // Calculate start and end in minutes
    const startMins = dragStart.hour * 60 + (dragStart.min || 0);
    const endMins = dragEnd.hour * 60 + (dragEnd.min || 0);
    const cellMins = hour * 60 + (min || 0);
    // Highlight only the cell(s) that match the selected range
    return cellMins >= Math.min(startMins, endMins) && cellMins < Math.max(startMins, endMins) + 30;
  };

  // Helper function to check if a cell should be highlighted during drag over
  const isCellDragOverHighlighted = (dayIdx, hour, min) => {
    if (!dragOverCell || !isDraggingEvent || !draggedEvent) return false;
    
    // Check if this cell is in the same day as the drag over cell
    if (dayIdx !== dragOverCell.dayIdx) return false;
    
    // Convert to minutes for easier comparison
    const cellMinutes = hour * 60 + min;
    const dragOverMinutes = dragOverCell.hour * 60 + dragOverCell.min;
    
    // Check if this cell is within the range that should be highlighted
    // The range starts from the drag over cell and spans the event's duration
    const cellsToSpan = dragOverCell.cellsToSpan || 1;
    const endMinutes = dragOverMinutes + (cellsToSpan * 30);
    
    return cellMinutes >= dragOverMinutes && cellMinutes < endMinutes;
  };

  return (
    <div className="toggl-calendar-root">
      {/* Top Bar */}
      <div className="toggl-topbar">
        <div className="toggl-topbar-left">
          <input className="toggl-input" placeholder="What are you working on?" />
        </div>
        <div className="toggl-topbar-right">
          <span className="toggl-timer-display">{formatTime(timerSeconds)}</span>
          <Button
            className={`toggl-play-btn${timerRunning ? " toggl-play-btn-running" : ""}`}
            aria-label={timerRunning ? "Pause timer" : "Start timer"}
            onClick={handleTimerClick}
            onDoubleClick={handleTimerDoubleClick}
            title={timerRunning ? "Pause timer (double-click to reset)" : "Start timer"}
            icon={timerRunning ? "pi pi-pause" : "pi pi-play"}
            rounded
            text
          />
          <Button
            className="p-ml-2"
            label="Save to Calendar"
            icon="pi pi-calendar-plus"
            disabled={timerSeconds === 0}
            onClick={handleOpenTimerDialog}
            severity="success"
            size="small"
          />
        </div>
      </div>

      {/* Timer-to-calendar Dialog */}
      <Dialog
        header="Add Timer to Calendar"
        visible={timerDialogOpen}
        onHide={() => setTimerDialogOpen(false)}
        style={{ width: '350px' }}
        modal
        footer={
          <div style={{display: 'flex', justifyContent: 'flex-end'}}>
            <Button label="Add" icon="pi pi-check" onClick={handleAddTimerEvent} autoFocus disabled={timerSeconds === 0 || !timerEventLabel.trim()} />
          </div>
        }
      >
        <div className="p-field" style={{marginBottom: 12}}>
          <label htmlFor="timerEventLabel">Label</label>
          <InputText
            id="timerEventLabel"
            value={timerEventLabel}
            onChange={e => setTimerEventLabel(e.target.value)}
            style={{width: '100%'}}
            autoFocus
          />
        </div>
        <div className="p-field" style={{marginBottom: 12}}>
          <label htmlFor="timerEventDay">Day</label>
          <Dropdown
            id="timerEventDay"
            value={timerEventDay}
            options={daysOfWeek.map((d, i) => ({ label: d, value: i }))}
            onChange={e => setTimerEventDay(e.value)}
            style={{width: '100%'}}
          />
        </div>
        <div className="p-field" style={{marginBottom: 12}}>
          <label htmlFor="timerEventStart">Start Hour</label>
          <InputNumber
            id="timerEventStart"
            value={timerEventStart}
            onValueChange={e => setTimerEventStart(e.value)}
            min={0}
            max={23}
            showButtons
            style={{width: '100%'}}
          />
        </div>
        <div className="p-field">
          <label htmlFor="timerEventColor">Color</label>
          <ColorPicker
            id="timerEventColor"
            value={timerEventColor.replace('#', '')}
            onChange={e => setTimerEventColor('#' + e.value)}
            format="hex"
            style={{marginLeft: 8}}
          />
        </div>
      </Dialog>

      {/* Week Selector & View Switcher */}
      <div className="toggl-weekbar">
        <div className="toggl-weekbar-left">
          <Button className="toggl-arrow-btn" onClick={handlePrevWeek} icon="pi pi-chevron-left" rounded text />
          <div className="toggl-week-selector-container" style={{ position: 'relative' }}>
            <div 
              className="toggl-week-label toggl-week-label-clickable" 
              onClick={handleWeekSelectorClick}
              style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              {weekLabel}
              <i className={`pi ${weekSelectorOpen ? 'pi-chevron-up' : 'pi-chevron-down'}`} style={{ fontSize: '12px' }} />
            </div>
            
            {/* Advanced Week Selector Dropdown */}
            {weekSelectorOpen && (
              <div className="toggl-week-selector-dropdown">
                <div className="toggl-week-selector-section">
                  <div className="toggl-week-selector-title">Quick Navigation</div>
                  <div className="toggl-week-selector-item" onClick={() => handleTodayClick()}>
                    <i className="pi pi-calendar" />
                    <span>Today</span>
                  </div>
                  <div className="toggl-week-selector-item" onClick={() => handleQuickWeekSelect('thisWeek')}>
                    <i className="pi pi-calendar-plus" />
                    <span>This Week</span>
                  </div>
                  <div className="toggl-week-selector-item" onClick={() => handleQuickWeekSelect('lastWeek')}>
                    <i className="pi pi-calendar-minus" />
                    <span>Last Week</span>
                  </div>
                  <div className="toggl-week-selector-item" onClick={() => handleQuickWeekSelect('nextWeek')}>
                    <i className="pi pi-calendar-plus" />
                    <span>Next Week</span>
                  </div>
                </div>
                
                <div className="toggl-week-selector-section">
                  <div className="toggl-week-selector-title">Month View</div>
                  <div className="toggl-week-selector-item" onClick={() => handleQuickWeekSelect('thisMonth')}>
                    <i className="pi pi-calendar" />
                    <span>This Month</span>
                  </div>
                  <div className="toggl-week-selector-item" onClick={() => handleQuickWeekSelect('lastMonth')}>
                    <i className="pi pi-calendar-minus" />
                    <span>Last Month</span>
                  </div>
                </div>
                
                <div className="toggl-week-selector-section">
                  <div className="toggl-week-selector-title">Quick Actions</div>
                  <div className="toggl-week-selector-item" onClick={() => {
                    setAddEvent({ dayIdx: 0, startHour: 9, endHour: 10 });
                    setEventLabel("");
                    setEventColor(defaultColors[0]);
                    setEventRepeatWeekly(false);
                    setWeekSelectorOpen(false);
                  }}>
                    <i className="pi pi-plus" />
                    <span>Add Event to This Week</span>
                  </div>

                </div>
                
                <div className="toggl-week-selector-section">
                  <div className="toggl-week-selector-title">Custom Range</div>
                  <div className="toggl-week-selector-date-inputs">
                    <div className="toggl-week-selector-date-input">
                      <label>Start Date</label>
                      <Calendar
                        value={customStartDate}
                        onChange={(e) => setCustomStartDate(e.value)}
                        dateFormat="mm/dd/yy"
                        placeholder="Start Date"
                        style={{ width: '100%' }}
                      />
                    </div>
                    <div className="toggl-week-selector-date-input">
                      <label>End Date</label>
                      <Calendar
                        value={customEndDate}
                        onChange={(e) => setCustomEndDate(e.value)}
                        dateFormat="mm/dd/yy"
                        placeholder="End Date"
                        style={{ width: '100%' }}
                      />
                    </div>
                    <Button 
                      label="Go to Range" 
                      onClick={handleCustomDateRange}
                      disabled={!customStartDate || !customEndDate}
                      size="small"
                      style={{ marginTop: '8px', width: '100%' }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
          <Button className="toggl-arrow-btn" onClick={handleNextWeek} icon="pi pi-chevron-right" rounded text />
          <div className="toggl-week-total">
            WEEK TOTAL <span>{weekStats.hours}:{weekStats.minutes.toString().padStart(2, '0')}:00</span>
          </div>
        </div>
        <div className="toggl-weekbar-right">
          <div className="toggl-view-switcher">
            <Button 
              className={`toggl-view-btn ${calendarView === 'week' ? 'toggl-view-btn-active' : ''}`} 
              label="Week" 
              onClick={() => setCalendarView('week')}
              text 
            />
            <Button 
              className={`toggl-view-btn ${calendarView === 'month' ? 'toggl-view-btn-active' : ''}`} 
              label="Month" 
              onClick={() => setCalendarView('month')}
              text 
            />
            <Button 
              className={`toggl-view-btn ${calendarView === 'list' ? 'toggl-view-btn-active' : ''}`} 
              label="List" 
              onClick={() => setCalendarView('list')}
              text 
            />
          </div>
          <div className="toggl-calendar-stats">
            <span className="toggl-stat-item">
              <i className="pi pi-clock" style={{ marginRight: '4px' }} />
              {allEvents.length} Events
            </span>
            <span className="toggl-stat-item">
              <i className="pi pi-calendar" style={{ marginRight: '4px' }} />
              {userEvents.filter(isEventInCurrentWeek).length} Week Events
            </span>
            <span className="toggl-stat-item">
              <i className="pi pi-calendar-plus" style={{ marginRight: '4px' }} />
              {userEvents.filter(ev => ev.repeatWeekly).length} Recurring
            </span>
          </div>
        </div>
      </div>

      {/* Main Content: Calendar Grid + Sidebar */}
      <div className="toggl-main-content">
        {/* Calendar Grid */}
        <div className="toggl-calendar-grid">
          <div className="toggl-calendar-header-row">
            <div className="toggl-calendar-header-cell toggl-calendar-header-empty"></div>
            {weekDates.map((date, idx) => (
              <div key={date.toISOString()} className={`toggl-calendar-header-cell${isSameDay(date, today) ? " toggl-calendar-header-today" : ""}`}>
                <div className="toggl-calendar-header-day">{daysOfWeek[idx]}</div>
                <div className="toggl-calendar-header-date">{date.getDate()}</div>
                <div className="toggl-calendar-header-total">
                  {(() => {
                    const dayEvents = allEvents.filter(ev => ev.dayIdx === idx);
                    if (dayEvents.length === 0) return "0:00:00";
                    const totalMinutes = dayEvents.reduce((total, ev) => {
                      const duration = (ev.endHour * 60 + (ev.endMin || 0)) - (ev.startHour * 60 + (ev.startMin || 0));
                      return total + duration;
                    }, 0);
                    const hours = Math.floor(totalMinutes / 60);
                    const minutes = totalMinutes % 60;
                    return `${hours}:${minutes.toString().padStart(2, '0')}:00`;
                  })()}
                </div>
              </div>
            ))}
          </div>
          {/* 3. Update calendar rendering to use timeSlots */}
          <div className="toggl-calendar-body">
            {allEvents.length === 0 && (
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '200px',
                color: '#888',
                fontSize: '16px',
                flexDirection: 'column',
                gap: '12px'
              }}>
                <i className="pi pi-calendar" style={{ fontSize: '48px', opacity: 0.5 }} />
                <div>No events for this week</div>
                <div style={{ fontSize: '14px', color: '#666' }}>
                  Click and drag on the calendar to add events, or use the week selector
                </div>
              </div>
            )}
            {timeSlots.map((slot, i) => (
              <div key={slot.label} className="toggl-calendar-row">
                <div className="toggl-calendar-time-cell">{slot.label}</div>
                {daysOfWeek.map((_, j) => {
                  // Replace the cellEvents filter logic in the calendar grid rendering with minute-based comparison
                  const cellStartMins = slot.hour * 60 + slot.min;
                  const cellEndMins = cellStartMins + 15;
                  const cellEvents = allEvents.filter(ev => {
                    if (ev.dayIdx !== j) return false;
                    const eventStartMins = ev.startHour * 60 + (ev.startMin || 0);
                    const eventEndMins = ev.endHour * 60 + (ev.endMin || 0);
                    // Show if the cell overlaps any part of the event
                    return cellStartMins < eventEndMins && cellEndMins > eventStartMins;
                  });

                  const cellKey = `${j}-${slot.hour}-${slot.min}`;
                  return (
                    <div
                      key={j}
                      ref={el => (cellRefs.current[cellKey] = el)}
                      className={`toggl-calendar-cell${isCellHighlighted(j, slot.hour, slot.min) ? " toggl-calendar-cell-highlight" : ""}${isCellDragOverHighlighted(j, slot.hour, slot.min) ? " toggl-calendar-cell-drag-over" : ""}`}
                      onMouseDown={e => handleCellMouseDown(j, slot.hour, slot.min, e, i)}
                      onMouseEnter={() => handleCellMouseEnter(j, slot.hour, slot.min)}
                      onMouseUp={() => handleCellMouseUp(j, slot.hour, slot.min)}
                      onClick={e => {
                        if (!dragging) {
                          handleCellClick(j, slot.hour, slot.min, e, i);
                        }
                      }}
                      onDragOver={e => handleCellDragOver(j, slot.hour, slot.min, e)}
                      onDrop={e => handleCellDrop(j, slot.hour, slot.min, e)}
                    >
                      {/* Render event blocks for this cell */}
                      {cellEvents.map((ev, idx, arr) => {
                        // Only render the event in its starting cell to avoid duplication
                        const isStartingCell = slot.hour === ev.startHour && slot.min === (ev.startMin || 0);
                        if (!isStartingCell) return null;
                        
                        // Calculate block height for the event's full duration
                        const durationMins = (ev.endHour * 60 + (ev.endMin || 0)) - (ev.startHour * 60 + (ev.startMin || 0));
                        // Each cell is 30 minutes, so calculate how many cells this event spans
                        const cellsToSpan = Math.ceil(durationMins / 30);
                        // Each cell is 60px tall, so multiply by 60
                        let blockHeight = cellsToSpan * 60;
                        
                        // Use preview height if this event is being resized
                        if (isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) && resizePreviewHeight) {
                          blockHeight = resizePreviewHeight;
                        }
                        

                        
                        // Calculate the grid row span for this event
                        const gridRowSpan = cellsToSpan;
                        
                        return (
                          <div
                            key={idx}
                            data-event-id={userEvents.indexOf(ev)}
                            className={`toggl-event-block${isDraggingEvent && draggedEvent && draggedEvent.originalIndex === userEvents.indexOf(ev) ? " toggl-event-block-dragging" : ""}${isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) ? " toggl-event-block-resizing" : ""}`}
                            style={{
                              background: isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) ? '#2a2a2a' : '#232323',
                              color: '#fff',
                              borderRadius: 10,
                              padding: '10px 14px',
                              fontSize: 16,
                              fontWeight: 600,
                              margin: '2px',
                              height: `${blockHeight}px`,
                              width: 'calc(100% - 4px)',
                              minHeight: `${blockHeight}px`,
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'flex-start',
                              alignItems: 'flex-start',
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              boxShadow: isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) ? '0 4px 16px rgba(78, 205, 196, 0.3)' : '0 2px 8px rgba(0, 0, 0, 0.2)',
                              border: isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) ? '2px solid #4ecdc4' : 'none',
                              zIndex: isDraggingEvent || isResizingEvent ? 15 : 5,
                              cursor: 'pointer',
                              gap: 0,
                              overflow: 'visible',
                              transition: isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) ? 'all 0.1s ease' : 'all 0.2s ease',
                            }}
                            draggable={allEvents.indexOf(ev) >= mockEvents.length}
                            onDragStart={e => {
                              // Prevent drag if resizing
                              if (e.target.getAttribute('data-resizing') === 'true') {
                                e.preventDefault();
                                return;
                              }
                              e.stopPropagation();
                              handleEventDragStart(ev, userEvents.indexOf(ev), allEvents.indexOf(ev) >= mockEvents.length);
                            }}
                            onDragEnd={e => {
                              e.stopPropagation();
                              handleEventDragEnd();
                            }}
                            onClick={e => {
                              // Prevent click if we're resizing or just finished resizing
                              if (isResizingEvent || justFinishedResize || e.target.getAttribute('data-resizing') === 'true') {
                                e.preventDefault();
                                e.stopPropagation();
                                return;
                              }
                              e.stopPropagation();
                              handleEventBlockClick(ev, userEvents.indexOf(ev), allEvents.indexOf(ev) >= mockEvents.length);
                            }}
                            onMouseDown={e => e.stopPropagation()}
                            onMouseUp={e => e.stopPropagation()}
                          >
                                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%', height: '100%', position: 'relative' }}>
                                <div style={{ flex: 1 }}>
                                  <span className="event-label">{ev.label}</span>
                                  <span className="event-duration">{formatTime((ev.endHour*60+ev.endMin-(ev.startHour*60+ev.startMin))*60)}</span>
                                  {isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) && (
                                    <div 
                                      className="resize-indicator"
                                      style={{
                                        position: 'absolute',
                                        top: '50%',
                                        right: '8px',
                                        transform: 'translateY(-50%)',
                                        background: 'rgba(78, 205, 196, 0.9)',
                                        color: '#000',
                                        padding: '2px 6px',
                                        borderRadius: '4px',
                                        fontSize: '10px',
                                        fontWeight: 'bold',
                                        zIndex: 20,
                                        animation: 'pulse 1s infinite'
                                      }}
                                    >
                                      DROP TO APPLY
                                    </div>
                                  )}
                                </div>
                              {allEvents.indexOf(ev) >= mockEvents.length && (
                                <i className="pi pi-bars" style={{ 
                                  fontSize: '12px', 
                                  color: '#666', 
                                  cursor: 'grab',
                                  marginLeft: '8px',
                                  opacity: 0.7
                                }} />
                              )}
                              {/* Resize guide - shows target size during resize */}
                              {isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) && resizePreviewHeight && (
                                <div 
                                  style={{
                                    position: 'absolute',
                                    bottom: 0,
                                    left: 0,
                                    right: 0,
                                    height: `${resizePreviewHeight}px`,
                                    border: '2px dashed #4ecdc4',
                                    background: 'rgba(78, 205, 196, 0.1)',
                                    borderRadius: 10,
                                    pointerEvents: 'none',
                                    zIndex: 5,
                                    opacity: 0.6
                                  }}
                                />
                              )}
                              {/* Smart resize suggestion */}
                              {isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) && (
                                <div 
                                  className="resize-suggestion"
                                  style={{
                                    position: 'absolute',
                                    top: '-40px',
                                    left: '50%',
                                    transform: 'translateX(-50%)',
                                    background: 'rgba(78, 205, 196, 0.95)',
                                    color: '#000',
                                    padding: '6px 12px',
                                    borderRadius: '6px',
                                    fontSize: '12px',
                                    fontWeight: 'bold',
                                    zIndex: 25,
                                    display: 'none',
                                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
                                    pointerEvents: 'none'
                                  }}
                                >
                                  💡 Snap to 1:00
                                </div>
                              )}
                              {/* Resize handle - only for user events */}
                              {allEvents.indexOf(ev) >= mockEvents.length && (
                                <div 
                                  className="toggl-event-resize-handle"
                                  onMouseDown={e => {
                                    console.log('Resize handle clicked!', ev.label);
                                    e.stopPropagation();
                                    e.preventDefault();
                                    handleResizeStart(ev, userEvents.indexOf(ev), allEvents.indexOf(ev) >= mockEvents.length, e);
                                  }}
                                  onMouseUp={e => {
                                    console.log('Resize handle mouse up!', ev.label);
                                    if (isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev)) {
                                      e.stopPropagation();
                                      e.preventDefault();
                                      handleResizeEnd(e);
                                    }
                                  }}
                                  onTouchStart={e => {
                                    console.log('Resize handle touched!', ev.label);
                                    e.stopPropagation();
                                    e.preventDefault();
                                    handleResizeStart(ev, userEvents.indexOf(ev), allEvents.indexOf(ev) >= mockEvents.length, e);
                                  }}
                                  style={{
                                    position: 'absolute',
                                    bottom: 0,
                                    left: 0,
                                    right: 0,
                                    height: isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) ? '20px' : '16px',
                                    cursor: 'ns-resize',
                                    background: isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) ? 'rgba(78, 205, 196, 0.3)' : 'rgba(255, 255, 255, 0.05)',
                                    zIndex: 10,
                                    borderBottom: isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) ? '3px solid #4ecdc4' : '2px solid rgba(255, 255, 255, 0.2)',
                                    transition: 'all 0.2s ease',
                                    backdropFilter: 'blur(2px)',
                                    WebkitBackdropFilter: 'blur(2px)'
                                  }}
                                  onMouseEnter={(e) => {
                                    if (!isResizingEvent || resizingEvent?.originalIndex !== userEvents.indexOf(ev)) {
                                      e.target.style.background = 'rgba(255, 255, 255, 0.15)';
                                      e.target.style.borderBottom = '2px solid rgba(255, 255, 255, 0.5)';
                                    }
                                    console.log('Hovering resize handle for:', ev.label);
                                  }}
                                  onMouseLeave={(e) => {
                                    if (!isResizingEvent || resizingEvent?.originalIndex !== userEvents.indexOf(ev)) {
                                      e.target.style.background = 'rgba(255, 255, 255, 0.05)';
                                      e.target.style.borderBottom = '2px solid rgba(255, 255, 255, 0.2)';
                                    }
                                  }}
                                  title="Drag to resize event duration"
                                >
                                  {/* Visual indicator for resize handle */}
                                  <div style={{
                                    position: 'absolute',
                                    bottom: '4px',
                                    left: '50%',
                                    transform: 'translateX(-50%)',
                                    width: isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) ? '32px' : '24px',
                                    height: isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) ? '4px' : '3px',
                                    background: isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) ? 'rgba(78, 205, 196, 0.8)' : 'rgba(255, 255, 255, 0.4)',
                                    borderRadius: '2px',
                                    transition: 'all 0.2s ease'
                                  }} />
                                  {/* Enhanced resize indicator with dots */}
                                  <div style={{
                                    position: 'absolute',
                                    bottom: '8px',
                                    left: '50%',
                                    transform: 'translateX(-50%)',
                                    display: 'flex',
                                    gap: '2px',
                                    opacity: isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) ? 1 : 0.3
                                  }}>
                                    {[1, 2, 3].map(dot => (
                                      <div key={dot} style={{
                                        width: '2px',
                                        height: '2px',
                                        background: 'rgba(255, 255, 255, 0.6)',
                                        borderRadius: '50%',
                                        animation: isResizingEvent && resizingEvent && resizingEvent.originalIndex === userEvents.indexOf(ev) ? `dotPulse 1.5s infinite ${dot * 0.2}s` : 'none'
                                      }} />
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          {/* Edit event dialog (PrimeReact) */}
          <Dialog
            header={null}
            visible={editDialogOpen}
            onHide={() => setEditDialogOpen(false)}
            style={{ width: '440px', background: '#181818', borderRadius: 18, boxShadow: '0 8px 32px rgba(0,0,0,0.32)', border: 'none', padding: 0 }}
            modal
            footer={null}
          >
            {/* In the Edit Event Dialog, use the same content wrapper as Add Event: */}
            <div style={{position: 'relative', padding: '36px 40px 32px 40px', color: '#fff', background: 'transparent'}}>
              <div style={{fontSize: 24, fontWeight: 700, marginBottom: 18, letterSpacing: 0.2}}>Edit Event</div>
              <InputText
                id="editEventLabel"
                value={editEventLabel}
                onChange={e => setEditEventLabel(e.target.value)}
                style={{width: '100%', fontSize: 22, fontWeight: 700, background: 'transparent', color: '#fff', border: 'none', marginBottom: 18, padding: 0}}
                autoFocus
                placeholder="Activity label"
              />
              <div style={{display: 'flex', flexDirection: 'row', gap: 18, marginBottom: 18, marginTop: 2, alignItems: 'center'}}>
                <span className="toggl-add-event-icon" title="Project"><i className="pi pi-folder" style={{fontSize: 22, color: '#fff'}} /></span>
                <span className="toggl-add-event-icon" title="Tags"><i className="pi pi-tag" style={{fontSize: 22, color: '#fff'}} /></span>
                <span className="toggl-add-event-icon" title="Note"><i className="pi pi-book" style={{fontSize: 22, color: '#fff'}} /></span>
                <span className="toggl-add-event-icon" title="Billable"><i className="pi pi-dollar" style={{fontSize: 22, color: '#fff'}} /></span>
              </div>
              <div style={{display: 'flex', alignItems: 'center', gap: 16, marginBottom: 18}}>
                <Calendar
                  value={editEventStartTime}
                  onChange={e => setEditEventStartTime(e.value)}
                  timeOnly
                  hourFormat="12"
                  style={{width: 160, minWidth: 160, background: '#232323', color: '#fff', borderRadius: 8, fontSize: 20, fontWeight: 600, border: 'none'}}
                  inputStyle={{background: '#232323', color: '#fff', fontSize: 20, fontWeight: 600, border: 'none', textAlign: 'center', padding: '10px 16px', width: '100%'}}
                  showIcon
                  iconDisplay="input"
                  touchUI
                />
                <span style={{fontSize: 22, color: '#aaa', margin: '0 8px'}}>→</span>
                <Calendar
                  value={editEventEndTime}
                  onChange={e => setEditEventEndTime(e.value)}
                  timeOnly
                  hourFormat="12"
                  style={{width: 160, minWidth: 160, background: '#232323', color: '#fff', borderRadius: 8, fontSize: 20, fontWeight: 600, border: 'none'}}
                  inputStyle={{background: '#232323', color: '#fff', fontSize: 20, fontWeight: 600, border: 'none', textAlign: 'center', padding: '10px 16px', width: '100%'}}
                  showIcon
                  iconDisplay="input"
                  touchUI
                />
              </div>
              <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18}}>
                <div style={{fontSize: 20, color: '#feca57', fontWeight: 700}}>
                  {(() => {
                    if (!editEventStartTime || !editEventEndTime) return '';
                    const start = editEventStartTime.getHours() * 60 + editEventStartTime.getMinutes();
                    const end = editEventEndTime.getHours() * 60 + editEventEndTime.getMinutes();
                    const dur = Math.max(0, end - start);
                    const h = Math.floor(dur / 60);
                    const m = dur % 60;
                    return `${h}:${m.toString().padStart(2,'0')}:00`;
                  })()}
                </div>
                <div>
                  <Checkbox inputId="editRepeatWeekly" checked={editEventRepeatWeekly} onChange={e => setEditEventRepeatWeekly(e.checked)} />
                  <label htmlFor="editRepeatWeekly" style={{color: '#f5f5f5', fontSize: 15, marginLeft: 8}}>Repeat weekly</label>
                </div>
              </div>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18}}>
                <Button label="Delete" icon="pi pi-trash" severity="danger" onClick={handleDeleteEvent} style={{borderRadius: 10, fontWeight: 700, fontSize: 16, padding: '8px 32px', background: 'transparent', color: '#ff6b6b', border: 'none'}} />
                <Button label="Save" icon="pi pi-check" onClick={handleEditEvent} autoFocus style={{borderRadius: 10, fontWeight: 700, fontSize: 16, padding: '8px 32px', background: '#fff', color: '#232323', border: 'none'}} />
              </div>
            </div>
          </Dialog>
        </div>
        {/* Add Event Modal (rendered once, outside the grid) */}
        <Dialog
          header={null}
          visible={!!addEvent}
          onHide={() => setAddEvent(null)}
          style={{ width: '700px', minHeight: '420px', background: '#181818', borderRadius: 18, boxShadow: '0 8px 32px rgba(0,0,0,0.32)', border: 'none', padding: 0 }}
          modal
          footer={null}
        >
          <div style={{position: 'relative', padding: '36px 40px 32px 40px', color: '#fff', background: 'transparent'}}>
            <div style={{fontSize: 24, fontWeight: 700, marginBottom: 18, letterSpacing: 0.2}}>Add Event</div>
            <form onSubmit={handleAddEvent}>
              <InputText
                className="toggl-add-event-input toggl-add-event-label-input"
                autoFocus
                placeholder="Activity label"
                value={eventLabel}
                onChange={e => setEventLabel(e.target.value)}
                style={{width: '100%', fontSize: 22, fontWeight: 700, background: 'transparent', color: '#fff', border: 'none', marginBottom: 18, padding: 0}}
              />
              <div style={{display: 'flex', flexDirection: 'row', gap: 18, marginBottom: 18, marginTop: 2, alignItems: 'center'}}>
                <span className="toggl-add-event-icon" title="Project" onClick={() => setShowProjectDropdown(v => !v)}><i className="pi pi-folder" style={{fontSize: 22, color: eventProject ? '#4ecdc4' : '#aaa'}} /></span>
                <span className="toggl-add-event-icon" title="Tags" onClick={() => setShowTagInput(v => !v)}><i className="pi pi-tag" style={{fontSize: 22, color: eventTags.length ? '#feca57' : '#aaa'}} /></span>
                <span className="toggl-add-event-icon" title="Note" onClick={() => setShowNoteInput(v => !v)}><i className="pi pi-book" style={{fontSize: 22, color: eventNote ? '#45b7d1' : '#aaa'}} /></span>
                <span className="toggl-add-event-icon" title="Billable" onClick={() => setShowBillableInput(v => !v)}><i className="pi pi-dollar" style={{fontSize: 22, color: eventBillable ? '#ff6b6b' : '#aaa'}} /></span>
              </div>
              {showProjectDropdown && (
                <div className="toggl-add-event-dropdown">
                  {projectOptions.map(opt => (
                    <div key={opt} className="toggl-add-event-dropdown-item" onClick={() => { setEventProject(opt); setShowProjectDropdown(false); }}>{opt}</div>
                  ))}
                </div>
              )}
              {showTagInput && (
                <div className="toggl-add-event-dropdown">
                  {tagOptions.map(opt => (
                    <div key={opt} className="toggl-add-event-dropdown-item" onClick={() => {
                      setEventTags(tags => tags.includes(opt) ? tags.filter(t => t !== opt) : [...tags, opt]);
                    }}>
                      <input type="checkbox" checked={eventTags.includes(opt)} readOnly style={{marginRight: 6}} />{opt}
                    </div>
                  ))}
                </div>
              )}
              {showNoteInput && (
                <div className="toggl-add-event-note-input">
                  <InputText
                    value={eventNote}
                    onChange={e => setEventNote(e.target.value)}
                    placeholder="Add a note..."
                    style={{width: '100%'}} />
                </div>
              )}
              {showBillableInput && (
                <div className="toggl-add-event-billable-input">
                  <Checkbox inputId="billable" checked={eventBillable} onChange={e => setEventBillable(e.checked)} />
                  <label htmlFor="billable" style={{color: '#fff', fontSize: 13, marginLeft: 6}}>Billable</label>
                </div>
              )}
              <div style={{display: 'flex', alignItems: 'center', gap: 16, marginBottom: 0}}>
                <Calendar
                  value={(() => { const d = new Date(); d.setHours(addEvent?.startHour || 0, eventStartMin || 0, 0, 0); return d; })()}
                  onChange={e => { const d = e.value; setAddEvent(a => ({...a, startHour: d.getHours()})); setEventStartMin(d.getMinutes()); }}
                  timeOnly
                  hourFormat="12"
                  style={{width: 160, minWidth: 160, background: '#232323', color: '#fff', borderRadius: 8, fontSize: 20, fontWeight: 600, border: 'none'}}
                  inputStyle={{background: '#232323', color: '#fff', fontSize: 20, fontWeight: 600, border: 'none', textAlign: 'center', padding: '10px 16px', width: '100%'}}
                  showIcon
                  iconDisplay="input"
                  touchUI
                />
                <span style={{fontSize: 22, color: '#aaa', margin: '0 8px'}}>→</span>
                <Calendar
                  value={(() => { const d = new Date(); d.setHours(addEvent?.endHour || 0, eventEndMin || 0, 0, 0); return d; })()}
                  onChange={e => { const d = e.value; setAddEvent(a => ({...a, endHour: d.getHours()})); setEventEndMin(d.getMinutes()); }}
                  timeOnly
                  hourFormat="12"
                  style={{width: 160, minWidth: 160, background: '#232323', color: '#fff', borderRadius: 8, fontSize: 20, fontWeight: 600, border: 'none'}}
                  inputStyle={{background: '#232323', color: '#fff', fontSize: 20, fontWeight: 600, border: 'none', textAlign: 'center', padding: '10px 16px', width: '100%'}}
                  showIcon
                  iconDisplay="input"
                  touchUI
                />
              </div>
              {/* In both add and edit event modals, move the duration display to just above the Repeat Weekly checkbox row.
                  For inline: use a flex row with gap, align-items center. For above: use a div with margin-bottom. */}
              <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18}}>
                <div style={{fontSize: 20, color: '#feca57', fontWeight: 700}}>
                  {(() => {
                    if (!addEvent) return '';
                    const start = (addEvent.startHour || 0) * 60 + (eventStartMin || 0);
                    const end = (addEvent.endHour || 0) * 60 + (eventEndMin || 0);
                    const dur = Math.max(0, end - start);
                    const h = Math.floor(dur / 60);
                    const m = dur % 60;
                    return `${h}:${m.toString().padStart(2,'0')}:00`;
                  })()}
                </div>
                <div>
                  <Checkbox inputId="addRepeatWeekly" checked={eventRepeatWeekly} onChange={e => setEventRepeatWeekly(e.checked)} />
                  <label htmlFor="addRepeatWeekly" style={{color: '#f5f5f5', fontSize: 15, marginLeft: 8}}>Repeat weekly</label>
                </div>
              </div>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18}}>
                <Button type="button" label="Cancel" className="toggl-add-event-cancel" severity="danger" size="small" onClick={() => setAddEvent(null)} text style={{borderRadius: 10, fontWeight: 700, fontSize: 16, padding: '8px 32px', background: 'transparent', color: '#ff6b6b', border: 'none'}} />
                <Button type="submit" label="Add" className="toggl-add-event-btn toggl-add-event-btn-large" size="large" style={{borderRadius: 10, fontWeight: 700, fontSize: 16, padding: '8px 32px', background: '#fff', color: '#232323', border: 'none'}} />
              </div>
            </form>
          </div>
        </Dialog>

        {/* Add Goal Dialog */}
        <Dialog
          header="Add New Goal"
          visible={showAddGoalDialog}
          onHide={() => setShowAddGoalDialog(false)}
          style={{ width: '400px' }}
          modal
          footer={
            <div style={{display: 'flex', justifyContent: 'flex-end', gap: '8px'}}>
              <Button label="Cancel" icon="pi pi-times" onClick={() => setShowAddGoalDialog(false)} className="p-button-text" />
              <Button label="Add Goal" icon="pi pi-check" onClick={handleAddGoal} autoFocus disabled={!newGoal.title.trim()} />
            </div>
          }
        >
          <div className="p-field" style={{marginBottom: 12}}>
            <label htmlFor="goalTitle">Title</label>
            <InputText
              id="goalTitle"
              value={newGoal.title}
              onChange={e => setNewGoal(prev => ({ ...prev, title: e.target.value }))}
              style={{width: '100%'}}
              placeholder="Enter goal title"
              autoFocus
            />
          </div>
          <div className="p-field" style={{marginBottom: 12}}>
            <label htmlFor="goalDescription">Description (Optional)</label>
            <InputText
              id="goalDescription"
              value={newGoal.description}
              onChange={e => setNewGoal(prev => ({ ...prev, description: e.target.value }))}
              style={{width: '100%'}}
              placeholder="Enter goal description"
            />
          </div>
          <div className="p-field" style={{marginBottom: 12}}>
            <label htmlFor="goalTargetHours">Target Hours</label>
            <InputNumber
              id="goalTargetHours"
              value={newGoal.targetHours}
              onValueChange={e => setNewGoal(prev => ({ ...prev, targetHours: e.value }))}
              min={0}
              max={1000}
              style={{width: '100%'}}
              placeholder="Enter target hours"
            />
          </div>
          <div className="p-field">
            <label htmlFor="goalDeadline">Deadline (Optional)</label>
            <Calendar
              id="goalDeadline"
              value={newGoal.deadline}
              onChange={e => setNewGoal(prev => ({ ...prev, deadline: e.value }))}
              dateFormat="mm/dd/yy"
              style={{width: '100%'}}
              placeholder="Select deadline"
            />
          </div>
        </Dialog>

        {/* Add Favorite Dialog */}
        <Dialog
          header="Add New Favorite"
          visible={showAddFavoriteDialog}
          onHide={() => setShowAddFavoriteDialog(false)}
          style={{ width: '400px' }}
          modal
          footer={
            <div style={{display: 'flex', justifyContent: 'flex-end', gap: '8px'}}>
              <Button label="Cancel" icon="pi pi-times" onClick={() => setShowAddFavoriteDialog(false)} className="p-button-text" />
              <Button label="Add Favorite" icon="pi pi-check" onClick={handleAddFavorite} autoFocus disabled={!newFavorite.title.trim()} />
            </div>
          }
        >
          <div className="p-field" style={{marginBottom: 12}}>
            <label htmlFor="favoriteTitle">Title</label>
            <InputText
              id="favoriteTitle"
              value={newFavorite.title}
              onChange={e => setNewFavorite(prev => ({ ...prev, title: e.target.value }))}
              style={{width: '100%'}}
              placeholder="Enter favorite title"
              autoFocus
            />
          </div>
          <div className="p-field" style={{marginBottom: 12}}>
            <label htmlFor="favoriteDescription">Description (Optional)</label>
            <InputText
              id="favoriteDescription"
              value={newFavorite.description}
              onChange={e => setNewFavorite(prev => ({ ...prev, description: e.target.value }))}
              style={{width: '100%'}}
              placeholder="Enter favorite description"
            />
          </div>
          <div className="p-field">
            <label htmlFor="favoriteColor">Color</label>
            <ColorPicker
              id="favoriteColor"
              value={newFavorite.color.replace('#', '')}
              onChange={e => setNewFavorite(prev => ({ ...prev, color: '#' + e.value }))}
              format="hex"
              style={{marginLeft: 8}}
            />
          </div>
        </Dialog>

        {/* Sidebar */}
        <div className="toggl-sidebar">
          <div className="toggl-sidebar-section">
            <div className="toggl-sidebar-header" onClick={() => setGoalsOpen((v) => !v)} style={{cursor: 'pointer'}}>
              Goals <Button className="toggl-sidebar-plus" icon="pi pi-plus" rounded text size="small" onClick={(e) => { e.stopPropagation(); setShowAddGoalDialog(true); }} />
              <i className={`pi ${goalsOpen ? 'pi-chevron-down' : 'pi-chevron-right'}`} style={{marginLeft: 8}} />
            </div>
            {goalsOpen && (
              <div className="toggl-sidebar-content">
                {goals.length === 0 ? (
                  <div style={{ color: '#888', fontSize: '14px', textAlign: 'center', padding: '20px' }}>
                    No goals yet. Click + to add one!
                  </div>
                ) : (
                  goals.map(goal => (
                    <div key={goal.id} style={{
                      background: goal.completed ? '#2a2a2a' : '#1a1a1a',
                      padding: '8px 12px',
                      margin: '4px 0',
                      borderRadius: '6px',
                      border: goal.completed ? '1px solid #4ecdc4' : '1px solid #444',
                      opacity: goal.completed ? 0.7 : 1
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ 
                            color: '#fff', 
                            fontWeight: goal.completed ? 'normal' : '600',
                            textDecoration: goal.completed ? 'line-through' : 'none'
                          }}>
                            {goal.title}
                          </div>
                          {goal.description && (
                            <div style={{ color: '#888', fontSize: '12px', marginTop: '2px' }}>
                              {goal.description}
                            </div>
                          )}
                          <div style={{ color: '#4ecdc4', fontSize: '11px', marginTop: '4px' }}>
                            Target: {goal.targetHours}h {goal.deadline && `• Due: ${new Date(goal.deadline).toLocaleDateString()}`}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <Button 
                            icon={goal.completed ? 'pi pi-check-circle' : 'pi pi-circle'} 
                            className="p-button-text p-button-sm" 
                            onClick={() => handleToggleGoal(goal.id)}
                            style={{ color: goal.completed ? '#4ecdc4' : '#666' }}
                          />
                          <Button 
                            icon="pi pi-trash" 
                            className="p-button-text p-button-sm" 
                            onClick={() => handleDeleteGoal(goal.id)}
                            style={{ color: '#ff6b6b' }}
                          />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
          <div className="toggl-sidebar-section">
            <div className="toggl-sidebar-header" onClick={() => setFavoritesOpen((v) => !v)} style={{cursor: 'pointer'}}>
              Favorites <Button className="toggl-sidebar-plus" icon="pi pi-plus" rounded text size="small" onClick={(e) => { e.stopPropagation(); setShowAddFavoriteDialog(true); }} />
              <i className={`pi ${favoritesOpen ? 'pi-chevron-down' : 'pi-chevron-right'}`} style={{marginLeft: 8}} />
            </div>
            {favoritesOpen && (
              <div className="toggl-sidebar-content">
                {favorites.length === 0 ? (
                  <div style={{ color: '#888', fontSize: '14px', textAlign: 'center', padding: '20px' }}>
                    No favorites yet. Click + to add one!
                  </div>
                ) : (
                  favorites.map(favorite => (
                    <div key={favorite.id} style={{
                      background: '#1a1a1a',
                      padding: '8px 12px',
                      margin: '4px 0',
                      borderRadius: '6px',
                      border: `1px solid ${favorite.color}`,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }} onClick={() => handleUseFavorite(favorite)}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ color: '#fff', fontWeight: '600' }}>
                            {favorite.title}
                          </div>
                          {favorite.description && (
                            <div style={{ color: '#888', fontSize: '12px', marginTop: '2px' }}>
                              {favorite.description}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                          <div style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            background: favorite.color,
                            marginRight: '4px'
                          }} />
                          <Button 
                            icon="pi pi-trash" 
                            className="p-button-text p-button-sm" 
                            onClick={(e) => { e.stopPropagation(); handleDeleteFavorite(favorite.id); }}
                            style={{ color: '#ff6b6b' }}
                          />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
          

        </div>
      </div>
      <Tooltip target=".toggl-event-block" content="Click to edit, drag to move" />
      <Tooltip target=".toggl-event-block[draggable='true']" content="Drag to move this event to another time slot" />
      <Tooltip target=".toggl-event-resize-handle" content="Drag to resize event duration" />
      <Tooltip target=".toggl-week-label-clickable" content="Click to open week selector. Keyboard shortcuts: ←/→ arrows, T for Today, W/M/L for views" />
      

    </div>
  );
};

export default TogglCalendarView; 