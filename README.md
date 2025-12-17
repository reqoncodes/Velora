# Velora Emergency Response System

A comprehensive emergency response system built with HTML, CSS, and Vanilla JavaScript, featuring Firebase Firestore integration for real-time data persistence.

## Features

- 🚨 **Emergency SOS System** - One-click emergency alert with incident type selection
- 👤 **User Dashboard** - Health monitoring, emergency status tracking
- 🧑‍🚒 **Responder Dashboard** - Real-time emergency coordination and tracking
- 📞 **Emergency Contacts** - Manage emergency contacts with CRUD operations
- 📊 **Analytics Dashboard** - Emergency data visualization and insights
- 📍 **Live Location Tracking** - GPS radar-style tracking visualization
- ❤️ **Health Monitoring** - Real-time health vitals (Heart Rate, SpO₂, Temperature)
- 📜 **Emergency History** - Complete emergency record tracking
- ⚙️ **Settings Management** - User preferences and privacy controls

## Technology Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+)
- **Backend:** Firebase Firestore (with localStorage fallback)
- **Architecture:** Client-side routing, modular JavaScript, ES6 modules

## Setup

1. Clone the repository:
```bash
git clone https://github.com/reqoncodes/Velora.git
cd Velora
```

2. Configure Firebase (optional):
   - Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
   - Enable Firestore Database
   - Copy your Firebase config to `js/firebase.js`
   - See `FIREBASE_QUICK_START.md` for detailed instructions

3. Open `index.html` in a web browser or use a local server:
```bash
# Using Python
python -m http.server 8000

# Using Node.js (http-server)
npx http-server

# Using VS Code Live Server extension
```

4. Access the application:
   - Open `http://localhost:8000` in your browser

## Usage

### As a User (Victim)
1. Log in with any username/password
2. Select "User" role
3. Add emergency contacts
4. Use SOS button to trigger emergency
5. Select incident type
6. Monitor emergency status and response progress

### As a Responder
1. Log in with any username/password
2. Select "Responder" role
3. View active emergencies
4. Accept and track emergencies
5. Update response timeline
6. Resolve emergencies

## Project Structure

```
Velora/
├── index.html              # Main HTML file
├── styles.css              # All styles
├── js/
│   ├── firebase.js         # Firebase configuration
│   ├── firebase-db.js      # Firestore database operations
│   ├── firebase-emergency.js # Emergency-specific Firestore operations
│   ├── state.js            # Global state management
│   ├── router.js           # Client-side routing
│   ├── auth.js             # Authentication handling
│   ├── emergency.js        # Emergency system logic
│   ├── victim.js           # User dashboard logic
│   ├── responder.js        # Responder dashboard logic
│   ├── analytics.js        # Analytics dashboard
│   ├── maps.js             # GPS tracking visualization
│   ├── health-summary.js    # Health monitoring
│   └── app.js              # Application bootstrap
├── FIREBASE_QUICK_START.md # Firebase setup guide
└── README.md               # This file
```

## Firebase Integration

The system uses Firebase Firestore for cloud data persistence with automatic localStorage fallback. See `FIREBASE_QUICK_START.md` for setup instructions.

### Collections
- `emergencies` - Emergency records
- `contacts` - User emergency contacts
- `settings` - User preferences
- `users` - Login events

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Edge (latest)
- Safari (latest)

## License

This project is part of a college capstone project (CCC181).

## Author

Developed for Velora Emergency Response System

