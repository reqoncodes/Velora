// ============================================
// GLOBAL STATE MANAGEMENT
// ============================================
const AppState = {
    isAuthenticated: false,
    username: null,
    role: null,
    status: "IDLE",
    currentScreen: "home",
    emergencyStatus: "IDLE",
    selectedIncident: null,
    contacts: [],
    emergencyHistory: [],
    emergency: {
        status: "IDLE",
        incidentType: null,
        timestamp: null,
        location: "Upper Hinaplanon, Iligan City",
        progressStep: 0
    },
    settings: {
        notificationsEnabled: true,
        vibrationEnabled: true,
        vibrationStrength: 3,
        locationSharing: true,
        healthDataSharing: true
    },
    responderState: {
        isAvailable: true,
        activeEmergencyId: null
    }
};

// Load contacts from Firebase or localStorage
async function loadContacts() {
    if (typeof FirebaseDB !== 'undefined' && AppState.username) {
        try {
            const contacts = await FirebaseDB.loadContacts(AppState.username);
            // Remove duplicates based on name and phone
            const uniqueContacts = [];
            const seen = new Set();
            
            contacts.forEach(contact => {
                const key = `${contact.name.toLowerCase()}-${contact.phone}`;
                if (!seen.has(key)) {
                    seen.add(key);
                    if (!contact.id) {
                        contact.id = String(Date.now()) + '-' + Math.random().toString(36).substr(2, 9);
                    }
                    uniqueContacts.push(contact);
                }
            });
            
            AppState.contacts = uniqueContacts;
            // Update localStorage with deduplicated contacts
            localStorage.setItem('velora_contacts', JSON.stringify(AppState.contacts));
            return;
        } catch (error) {
            console.error('Error loading contacts:', error);
        }
    }
    
    // Fallback to localStorage
    const stored = localStorage.getItem('velora_contacts');
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            // Remove duplicates based on name and phone
            const uniqueContacts = [];
            const seen = new Set();
            
            parsed.forEach(contact => {
                const key = `${contact.name.toLowerCase()}-${contact.phone}`;
                if (!seen.has(key)) {
                    seen.add(key);
                    if (!contact.id) {
                        contact.id = String(Date.now()) + '-' + Math.random().toString(36).substr(2, 9);
                    }
                    uniqueContacts.push(contact);
                }
            });
            
            AppState.contacts = uniqueContacts;
            // Update localStorage with deduplicated contacts
            localStorage.setItem('velora_contacts', JSON.stringify(AppState.contacts));
        } catch (e) {
            AppState.contacts = [];
        }
    }
}

// Save contacts to Firebase or localStorage
async function saveContacts() {
    // Always save to localStorage first
    localStorage.setItem('velora_contacts', JSON.stringify(AppState.contacts));
    
    // Fire-and-forget Firebase save (non-blocking)
    if (typeof FirebaseDB !== 'undefined' && AppState.username) {
        FirebaseDB.saveContacts(AppState.username, AppState.contacts).catch(err => {
            console.error('Error saving contacts to Firebase:', err);
        });
    }
}

// Load settings from Firebase or localStorage
async function loadSettings() {
    if (typeof FirebaseDB !== 'undefined' && AppState.username) {
        try {
            const settings = await FirebaseDB.loadSettings(AppState.username);
            if (settings) {
                AppState.settings = { ...AppState.settings, ...settings };
            }
            return;
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    }
    
    // Fallback to localStorage
    const stored = localStorage.getItem('velora_settings');
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            AppState.settings = { ...AppState.settings, ...parsed };
        } catch (e) {
            // Use defaults
        }
    }
}

// Save settings to Firebase or localStorage
async function saveSettings() {
    // Always save to localStorage first
    localStorage.setItem('velora_settings', JSON.stringify(AppState.settings));
    
    // Fire-and-forget Firebase save (non-blocking)
    if (typeof FirebaseDB !== 'undefined' && AppState.username) {
        FirebaseDB.saveSettings(AppState.username, AppState.settings).catch(err => {
            console.error('Error saving settings to Firebase:', err);
        });
    }
}

// Load emergency history from Firebase or localStorage
async function loadEmergencyHistory() {
    if (typeof FirebaseDB !== 'undefined' && AppState.username) {
        try {
            AppState.emergencyHistory = await FirebaseDB.loadEmergencyHistory(AppState.username);
            return;
        } catch (error) {
            console.error('Error loading emergency history:', error);
        }
    }
    
    // Fallback to localStorage
    const stored = localStorage.getItem('velora_emergency_history');
    if (stored) {
        try {
            AppState.emergencyHistory = JSON.parse(stored);
        } catch (e) {
            AppState.emergencyHistory = [];
        }
    }
}

// Save emergency history to Firebase or localStorage
async function saveEmergencyHistory() {
    if (typeof FirebaseDB !== 'undefined' && FirebaseDB.useFirebase && AppState.username) {
        // Note: Individual updates are handled by FirebaseDB.updateEmergencyHistory
        // This function is kept for localStorage fallback
    }
    
    // Always save to localStorage as backup
    localStorage.setItem('velora_emergency_history', JSON.stringify(AppState.emergencyHistory));
}

// Initialize on load (async - will load from Firebase if available)
// Note: These are now async functions, but we call them synchronously for initial load
// Firebase will sync in the background
loadContacts();
loadSettings();
loadEmergencyHistory();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AppState;
}

