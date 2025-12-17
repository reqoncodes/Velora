# Firebase Setup Guide for Velora Emergency Response System

## Overview
Velora now supports Firebase Firestore for cloud data persistence. The system automatically falls back to localStorage if Firebase is not configured.

## Setup Steps

### 1. Create a Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project"
3. Enter project name: `velora-emergency` (or your choice)
4. Disable Google Analytics (optional for development)
5. Click "Create project"

### 2. Get Your Firebase Configuration
1. In Firebase Console, click the gear icon ⚙️ next to "Project Overview"
2. Select "Project settings"
3. Scroll down to "Your apps" section
4. Click the web icon `</>` to add a web app
5. Register app name: `Velora Web App`
6. Copy the `firebaseConfig` object

### 3. Update Configuration File
Open `js/firebase.js` and replace the placeholder values:

```javascript
const firebaseConfig = {
    apiKey: "AIzaSy...", // Your actual API key
    authDomain: "velora-emergency.firebaseapp.com",
    projectId: "velora-emergency",
    storageBucket: "velora-emergency.appspot.com",
    messagingSenderId: "123456789012",
    appId: "1:123456789012:web:abcdef123456"
};
```

### 4. Set Up Firestore Database
1. In Firebase Console, go to "Firestore Database"
2. Click "Create database"
3. Select "Start in test mode" (for development)
4. Choose a location (closest to your users)
5. Click "Enable"

### 5. Set Up Firestore Security Rules (IMPORTANT)
Go to Firestore Database > Rules and update:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only read/write their own data
    match /contacts/{contactId} {
      allow read, write: if request.auth != null && resource.data.userId == request.auth.uid;
    }
    
    match /settings/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    match /emergencies/{emergencyId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && request.resource.data.userId == request.auth.uid;
      allow update: if request.auth != null;
    }
  }
}
```

**Note:** For production, implement proper authentication and stricter rules.

## Data Structure

### Collections

#### `contacts`
```javascript
{
  id: "auto-generated",
  userId: "username",
  name: "Contact Name",
  phone: "1234567890",
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z"
}
```

#### `settings`
```javascript
{
  id: "username", // Document ID = userId
  notificationsEnabled: true,
  vibrationEnabled: true,
  vibrationStrength: 3,
  locationSharing: true,
  healthDataSharing: true,
  updatedAt: "2024-01-01T00:00:00.000Z"
}
```

#### `emergencies`
```javascript
{
  id: "auto-generated",
  userId: "username",
  incidentType: "Chest Pain",
  location: "Upper Hinaplanon, Iligan City",
  startedAt: "2024-01-01T00:00:00.000Z",
  endedAt: null, // or timestamp when resolved
  status: "ACTIVE" | "COMPLETED" | "CANCELLED",
  resolutionType: "resolved" | "transported" | "false_alarm",
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z"
}
```

## Features

### ✅ Automatic Fallback
- If Firebase is not configured, the system uses localStorage
- No errors, seamless experience

### ✅ Dual Persistence
- Data is saved to both Firebase and localStorage
- localStorage acts as backup/offline cache

### ✅ Real-time Updates (Future)
- Subscribe to emergency updates
- Real-time responder coordination

## Testing

1. **Without Firebase:**
   - System works with localStorage
   - Check console: "Using localStorage fallback"

2. **With Firebase:**
   - Configure `firebase-config.js`
   - Check console: "Firebase initialized successfully"
   - Data syncs to Firestore

## Troubleshooting

### Firebase not initializing
- Check browser console for errors
- Verify `firebase-config.js` has correct values
- Ensure Firestore is enabled in Firebase Console

### Data not syncing
- Check browser console for errors
- Verify Firestore security rules allow read/write
- Check network tab for failed requests

### localStorage fallback not working
- Check if `js/firebase-db.js` is loaded
- Verify `js/state.js` functions are available

## Next Steps

1. **Authentication:** Integrate Firebase Authentication
2. **Real-time:** Add Firestore listeners for live updates
3. **Offline:** Enable Firestore offline persistence
4. **Security:** Implement proper authentication and rules

## Support

For issues or questions, check:
- [Firebase Documentation](https://firebase.google.com/docs)
- [Firestore Documentation](https://firebase.google.com/docs/firestore)

