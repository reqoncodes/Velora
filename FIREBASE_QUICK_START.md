# 🔥 Firebase Quick Start Guide for Velora

## Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Add project"** or **"Create a project"**
3. Enter project name: `velora-emergency` (or your choice)
4. **Disable Google Analytics** (optional, for faster setup)
5. Click **"Create project"**
6. Wait for project creation (30-60 seconds)
7. Click **"Continue"**

## Step 2: Enable Firestore Database

1. In Firebase Console, click **"Firestore Database"** in the left menu
2. Click **"Create database"**
3. Select **"Start in test mode"** (for development)
   - ⚠️ **Important:** This allows read/write for 30 days. Update rules later!
4. Choose a **location** (closest to your users, e.g., `asia-southeast1` for Philippines)
5. Click **"Enable"**
6. Wait for database creation (30-60 seconds)

## Step 3: Get Your Firebase Configuration

1. In Firebase Console, click the **gear icon ⚙️** next to "Project Overview"
2. Select **"Project settings"**
3. Scroll down to **"Your apps"** section
4. If you don't have a web app yet:
   - Click the **web icon `</>`**
   - Register app name: `Velora Web App`
   - Click **"Register app"**
5. **Copy the `firebaseConfig` object** - it looks like this:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "velora-emergency.firebaseapp.com",
  projectId: "velora-emergency",
  storageBucket: "velora-emergency.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890"
};
```

## Step 4: Update Your Configuration File

1. Open `js/firebase.js` in your project
2. **Replace** the placeholder values with your actual Firebase config:

```javascript
const firebaseConfig = {
    apiKey: "AIzaSy...", // Paste your actual API key here
    authDomain: "velora-emergency.firebaseapp.com", // Your actual auth domain
    projectId: "velora-emergency", // Your actual project ID
    storageBucket: "velora-emergency.appspot.com", // Your actual storage bucket
    messagingSenderId: "123456789012", // Your actual sender ID
    appId: "1:123456789012:web:abcdef1234567890" // Your actual app ID
};
```

3. **Save the file**
4. **Refresh your browser** (Ctrl+Shift+R or Cmd+Shift+R)

## Step 5: Set Up Firestore Security Rules (IMPORTANT)

1. In Firebase Console, go to **"Firestore Database"** → **"Rules"** tab
2. **Replace** the default rules with this:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow read/write for development (30 days)
    // TODO: Implement proper authentication rules for production
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

3. Click **"Publish"**

⚠️ **Security Note:** The above rules allow anyone to read/write. For production:
- Implement Firebase Authentication
- Add user-based rules (see `FIREBASE_SETUP.md` for examples)

## Step 6: Verify It's Working

1. **Open your browser console** (F12)
2. **Refresh the page**
3. You should see:
   ```
   🔥 Firebase initialized once
   Firebase exported to window for non-module scripts
   Firebase integration: Active
   ```

4. **Test the app:**
   - Log in as a victim
   - Add a contact
   - Trigger an emergency
   - Check Firebase Console → Firestore Database → You should see data!

## Troubleshooting

### ❌ "Firebase config not set"
- **Solution:** Make sure you replaced ALL placeholder values in `js/firebase.js`
- Check that `projectId` is not "YOUR_PROJECT_ID"
- Check that `apiKey` is not "YOUR_API_KEY"

### ❌ "Permission denied"
- **Solution:** Update Firestore security rules (Step 5)
- Make sure rules are published

### ❌ "Failed to get document because the client is offline"
- **Solution:** Check your internet connection
- Firestore requires internet connection

### ❌ Firebase not initializing
- **Solution:** 
  - Check browser console for specific errors
  - Verify all config values are correct (no typos)
  - Make sure Firestore is enabled in Firebase Console

## Next Steps

✅ **Firebase is now enabled!**

Your app will now:
- Save contacts to Firestore
- Save settings to Firestore
- Save emergency history to Firestore
- Enable real-time updates for responders
- Sync data across devices

**For production:**
- Implement Firebase Authentication
- Update security rules to be user-specific
- Enable Firestore offline persistence
- Set up proper error handling

---

**Need help?** Check `FIREBASE_SETUP.md` for detailed documentation.

