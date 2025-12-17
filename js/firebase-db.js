// ============================================
// FIREBASE DATABASE INTEGRATION
// ============================================
// Import Firebase from single source
import { db, firebaseReady } from "./firebase.js";
import { 
    collection, 
    doc, 
    getDocs, 
    getDoc, 
    setDoc, 
    updateDoc, 
    deleteDoc, 
    query, 
    where, 
    orderBy,
    addDoc,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const FirebaseDB = {
    // ============================================
    // CONTACTS
    // ============================================
    async loadContacts(userId) {
        if (!firebaseReady || !userId || !db) {
            return this.loadContactsLocal();
        }
        
        try {
            const contactsRef = collection(db, 'contacts');
            const q = query(contactsRef, where('userId', '==', userId));
            const snapshot = await getDocs(q);
            
            const contacts = [];
            snapshot.forEach(doc => {
                contacts.push({ id: doc.id, ...doc.data() });
            });
            
            // Sync to localStorage as backup
            localStorage.setItem('velora_contacts', JSON.stringify(contacts));
            return contacts;
        } catch (error) {
            // Check if it's an offline or permission error
            if (error.code === 'unavailable' || error.code === 'failed-precondition' || error.code === 'permission-denied') {
                console.warn('Firebase unavailable or permission denied - using localStorage');
            } else {
                console.error('Error loading contacts from Firebase:', error);
            }
            return this.loadContactsLocal();
        }
    },
    
    loadContactsLocal() {
        const stored = localStorage.getItem('velora_contacts');
        if (stored) {
            try {
                return JSON.parse(stored);
            } catch (e) {
                return [];
            }
        }
        return [];
    },
    
    async saveContacts(userId, contacts) {
        // Note: localStorage is already saved by state.js saveContacts() function
        // We only handle Firebase here to avoid duplicate localStorage writes
        
        if (!firebaseReady || !userId || !db) {
            return;
        }
        
        try {
            // Get existing contacts
            const contactsRef = collection(db, 'contacts');
            const q = query(contactsRef, where('userId', '==', userId));
            const snapshot = await getDocs(q);
            
            // Delete removed contacts
            const existingIds = new Set(snapshot.docs.map(d => d.id));
            const currentIds = new Set(contacts.map(c => String(c.id))); // Convert to strings
            
            for (const docId of existingIds) {
                if (!currentIds.has(docId)) {
                    await deleteDoc(doc(db, 'contacts', docId));
                }
            }
            
            // Add/update contacts
            for (const contact of contacts) {
                // Ensure ID is a valid string (Firestore requirement)
                const contactId = String(contact.id);
                
                // Validate contact ID (must be non-empty string)
                if (!contactId || contactId.trim() === '') {
                    console.warn('Skipping contact with invalid ID:', contact);
                    continue;
                }
                
                const contactRef = doc(db, 'contacts', contactId);
                await setDoc(contactRef, {
                    userId: userId,
                    name: contact.name,
                    phone: contact.phone,
                    createdAt: contact.createdAt || new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                }, { merge: true });
            }
        } catch (error) {
            // Check if it's an offline error
            if (error.code === 'unavailable' || error.code === 'failed-precondition') {
                console.warn('Firebase offline - contacts saved to localStorage only');
            } else {
                console.error('Error saving contacts to Firebase:', error);
            }
        }
    },
    
    // ============================================
    // SETTINGS
    // ============================================
    async loadSettings(userId) {
        if (!firebaseReady || !userId || !db) {
            return this.loadSettingsLocal();
        }
        
        try {
            const settingsRef = doc(db, 'settings', userId);
            const settingsSnap = await getDoc(settingsRef);
            
            if (settingsSnap.exists()) {
                const settings = settingsSnap.data();
                // Sync to localStorage
                localStorage.setItem('velora_settings', JSON.stringify(settings));
                return settings;
            }
            
            return null;
        } catch (error) {
            // Check if it's an offline or permission error
            if (error.code === 'unavailable' || error.code === 'failed-precondition' || error.code === 'permission-denied') {
                console.warn('Firebase unavailable or permission denied - using localStorage');
            } else {
                console.error('Error loading settings from Firebase:', error);
            }
            return this.loadSettingsLocal();
        }
    },
    
    loadSettingsLocal() {
        const stored = localStorage.getItem('velora_settings');
        if (stored) {
            try {
                return JSON.parse(stored);
            } catch (e) {
                return null;
            }
        }
        return null;
    },
    
    async saveSettings(userId, settings) {
        localStorage.setItem('velora_settings', JSON.stringify(settings));
        
        if (!firebaseReady || !userId || !db) {
            return;
        }
        
        try {
            const settingsRef = doc(db, 'settings', userId);
            await setDoc(settingsRef, {
                ...settings,
                updatedAt: new Date().toISOString()
            }, { merge: true });
        } catch (error) {
            // Check if it's an offline error
            if (error.code === 'unavailable' || error.code === 'failed-precondition' || error.code === 'permission-denied') {
                console.warn('Firebase offline or permission denied - settings saved to localStorage only');
            } else {
                console.error('Error saving settings to Firebase:', error);
            }
        }
    },
    
    // ============================================
    // EMERGENCY HISTORY
    // ============================================
    async loadEmergencyHistory(userId) {
        if (!firebaseReady || !userId) {
            return this.loadEmergencyHistoryLocal();
        }
        
        try {
            const historyRef = collection(db, 'emergencies');
            const q = query(
                historyRef,
                where('userId', '==', userId),
                orderBy('startedAt', 'desc')
            );
            const snapshot = await getDocs(q);
            
            const history = [];
            snapshot.forEach(doc => {
                history.push({ id: doc.id, ...doc.data() });
            });
            
            // Sync to localStorage
            localStorage.setItem('velora_emergency_history', JSON.stringify(history));
            return history;
        } catch (error) {
            console.error('Error loading emergency history from Firebase:', error);
            return this.loadEmergencyHistoryLocal();
        }
    },
    
    loadEmergencyHistoryLocal() {
        const stored = localStorage.getItem('velora_emergency_history');
        if (stored) {
            try {
                return JSON.parse(stored);
            } catch (e) {
                return [];
            }
        }
        return [];
    },
    
    async addEmergencyHistory(userId, emergencyData) {
        const entry = {
            id: Date.now().toString(),
            userId: userId,
            incidentType: emergencyData.incidentType || null,
            location: emergencyData.location || "Upper Hinaplanon, Iligan City",
            startedAt: emergencyData.startedAt || new Date().toISOString(),
            endedAt: emergencyData.endedAt || null,
            status: emergencyData.status || "ACTIVE",
            resolutionType: emergencyData.resolutionType || null,
            createdAt: new Date().toISOString()
        };
        
        // Add to local state first
        AppState.emergencyHistory.push(entry);
        localStorage.setItem('velora_emergency_history', JSON.stringify(AppState.emergencyHistory));
        
        if (!firebaseReady || !userId) {
            return entry;
        }
        
        try {
            const historyRef = collection(db, 'emergencies');
            const docRef = await addDoc(historyRef, entry);
            entry.id = docRef.id; // Use Firebase-generated ID
            // Update local state with Firebase ID
            const index = AppState.emergencyHistory.findIndex(e => e.id === Date.now().toString());
            if (index !== -1) {
                AppState.emergencyHistory[index].id = docRef.id;
            }
            return entry;
        } catch (error) {
            console.error('Error adding emergency to Firebase:', error);
            return entry;
        }
    },
    
    async updateEmergencyHistory(emergencyId, updates) {
        // Update local state
        const index = AppState.emergencyHistory.findIndex(e => e.id === emergencyId);
        if (index !== -1) {
            Object.assign(AppState.emergencyHistory[index], updates);
            localStorage.setItem('velora_emergency_history', JSON.stringify(AppState.emergencyHistory));
        }
        
        if (!firebaseReady) {
            return;
        }
        
        try {
            const emergencyRef = doc(db, 'emergencies', emergencyId);
            await updateDoc(emergencyRef, {
                ...updates,
                updatedAt: new Date().toISOString()
            });
        } catch (error) {
            console.error('Error updating emergency in Firebase:', error);
        }
    },
    
    // ============================================
    // REAL-TIME SUBSCRIPTIONS
    // ============================================
    async subscribeToEmergencies(userId, callback) {
        if (!firebaseReady || !userId) {
            return null;
        }
        
        try {
            const emergenciesRef = collection(db, 'emergencies');
            const q = query(emergenciesRef, where('userId', '==', userId));
            
            return onSnapshot(q, (snapshot) => {
                const emergencies = [];
                snapshot.forEach(doc => {
                    emergencies.push({ id: doc.id, ...doc.data() });
                });
                // Update AppState
                AppState.emergencyHistory = emergencies;
                // Update localStorage
                localStorage.setItem('velora_emergency_history', JSON.stringify(emergencies));
                callback(emergencies);
            });
        } catch (error) {
            console.error('Error setting up real-time subscription:', error);
            return null;
        }
    },
    
    async subscribeToActiveEmergencies(callback) {
        if (!firebaseReady) {
            return null;
        }
        
        try {
            const emergenciesRef = collection(db, 'emergencies');
            const q = query(emergenciesRef, where('status', '==', 'ACTIVE'));
            
            return onSnapshot(q, (snapshot) => {
                const emergencies = [];
                snapshot.forEach(doc => {
                    emergencies.push({ id: doc.id, ...doc.data() });
                });
                callback(emergencies);
            });
        } catch (error) {
            console.error('Error setting up active emergencies subscription:', error);
            return null;
        }
    }
};

// Make available globally for non-module scripts
window.FirebaseDB = FirebaseDB;

// Export for use in other modules
export default FirebaseDB;
