// Time-related constants
export const TIME_SLOTS = Array.from({ length: 24 * 2 }, (_, i) => {
  const hour = Math.floor(i / 2);
  const min = (i % 2) * 30;
  const ampm = hour < 12 ? 'AM' : 'PM';
  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  const label = `${displayHour}:${min.toString().padStart(2, '0')} ${ampm}`;
  return { hour, min, label };
});

export const DAYS_OF_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Color constants
export const DEFAULT_COLORS = ["#4ecdc4", "#ff6b6b", "#feca57", "#45b7d1", "#96ceb4"];

// UI constants
export const CELL_HEIGHT = 60; // Height of each time cell in pixels
export const MINUTES_PER_CELL = 30; // Each cell represents 30 minutes
export const MIN_RESIZE_THRESHOLD = 5; // Minimum minutes for resize to be valid
export const MAX_EVENT_DURATION = 24 * 60; // Maximum event duration in minutes

// Animation durations
export const ANIMATION_DURATIONS = {
  RESIZE_SUCCESS: 500,
  FADE_IN_OUT: 2000,
  PULSE: 1000,
  DOT_PULSE: 1500
};

// Local storage keys
export const STORAGE_KEYS = {
  USER_EVENTS: 'userEvents',
  USER_SETTINGS: 'userSettings',
  THEME: 'theme'
};

// Keyboard shortcuts
export const KEYBOARD_SHORTCUTS = {
  ESCAPE: 'Escape',
  ENTER: 'Enter',
  ARROW_LEFT: 'ArrowLeft',
  ARROW_RIGHT: 'ArrowRight',
  TODAY: 't',
  WEEK_VIEW: 'w',
  MONTH_VIEW: 'm',
  LIST_VIEW: 'l'
};

// Common time blocks for smart suggestions
export const COMMON_TIME_BLOCKS = [15, 30, 45, 60, 90, 120];

// Error messages
export const ERROR_MESSAGES = {
  INVALID_EVENT_TIME: 'Invalid event time',
  RESIZE_TOO_SMALL: 'Resize too small, ignoring',
  EVENT_NOT_FOUND: 'Event not found',
  NETWORK_ERROR: 'Network error occurred',
  STORAGE_ERROR: 'Failed to save data'
};

// Success messages
export const SUCCESS_MESSAGES = {
  EVENT_ADDED: 'Event added successfully',
  EVENT_UPDATED: 'Event updated successfully',
  EVENT_DELETED: 'Event deleted successfully',
  RESIZE_COMPLETED: 'Event resized successfully'
}; 