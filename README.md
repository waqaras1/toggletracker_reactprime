# Toggl Track Timer Clone

A React-based clone of the Toggl Track timer interface, built with modern web technologies and PrimeReact components.

## Features

- ⏱️ **Real-time Timer**: Start, pause, and stop time tracking
- 📝 **Task Description**: Add detailed descriptions for your work
- 🎯 **Project Management**: Select projects and clients from dropdown menus
- 📅 **Date Selection**: Choose specific dates for time entries
- 💰 **Billable Tracking**: Mark tasks as billable with visual indicators
- 📊 **Recent Entries**: View your tracking history
- 📱 **Responsive Design**: Works seamlessly on desktop and mobile devices
- 🗓️ **Calendar View**: Weekly calendar with 30-minute time slots
- ✏️ **Event Management**: Add, edit, and delete calendar events
- 🎨 **Drag & Drop**: Move events between time slots and days by dragging
- 🔄 **Recurring Events**: Set events to repeat weekly
- 🏷️ **Event Properties**: Add projects, tags, notes, and billable status to events

## Tech Stack

- **React 19.1.0** - Latest React with modern features
- **Vite** - Fast build tool and development server
- **PrimeReact** - Rich UI component library
- **PrimeFlex** - CSS utility framework
- **PrimeIcons** - Icon library

## Getting Started

### Prerequisites

- Node.js (version 16 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Routine-Tracker
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:5173`

## Usage

### Timer Controls
- **Play Button**: Start the timer
- **Pause Button**: Pause the timer (appears when running)
- **Stop Button**: Stop and reset the timer

### Adding Tasks
1. Enter a description in the "What are you working on?" field
2. Select a project from the project dropdown
3. Optionally select a client
4. Choose a date if different from today
5. Toggle the billable button if the task is billable

### Calendar Events
1. **Adding Events**: Click and drag on the calendar to select a time slot, then fill in the event details
2. **Editing Events**: Click on any event to edit its properties
3. **Moving Events**: Drag events to different time slots or days - look for the drag handle (⋮⋮) icon
4. **Recurring Events**: Check "Repeat weekly" to make events repeat every week

### Project Management
- Projects are displayed with color-coded indicators
- Clients are automatically associated with projects
- Recent entries show your tracking history

## Project Structure

```
src/
├── Components/
│   ├── TogglTimer.jsx          # Main timer component
│   ├── TogglTimer.css          # Timer-specific styles
│   ├── TogglCalendarView.jsx   # Calendar view with drag & drop
│   ├── TogglCalendarView.css   # Calendar-specific styles
│   ├── RoutineTracker.jsx      # Routine tracking component
│   └── RoutineTracker.css      # Routine-specific styles
├── App.jsx                     # Main app component
├── App.css                     # Global styles
├── index.css                   # Base styles
└── main.jsx                   # App entry point
```

## Customization

### Adding New Projects
Edit the `projects` array in `TogglTimer.jsx`:

```javascript
const projects = [
  { id: 1, name: "Your Project", client: "Your Client", color: "#your-color" },
  // Add more projects...
];
```

### Styling
- Modify `TogglTimer.css` for component-specific styles
- Update `App.css` for global PrimeReact overrides
- Edit `index.css` for base styles

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Code Style

This project uses ESLint for code quality. Run `npm run lint` to check for issues.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is for educational purposes. Toggl Track is a registered trademark of Toggl OÜ.

## Acknowledgments

- Inspired by Toggl Track's excellent time tracking interface
- Built with PrimeReact components for consistent UI/UX
- Uses modern React patterns and best practices
