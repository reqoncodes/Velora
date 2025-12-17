// ============================================
// FIREBASE EMERGENCY SERVICE
// ============================================
// Import Firebase from single source
import { db, firebaseReady } from "./firebase.js";
import { 
    collection, 
    doc, 
    addDoc, 
    updateDoc, 
    getDocs, 
    query, 
    where, 
    orderBy,
    onSnapshot,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Calculate priority based on incident type
function calculatePriority(incidentType) {
    if (!incidentType) return "MEDIUM";
    const priorityMap = {
        "Unconsciousness": "URGENT",
        "Chest Pain": "URGENT",
        "Breathing Difficulty": "URGENT",
        "Accident": "HIGH",
        "Other": "MEDIUM"
    };
    return priorityMap[incidentType] || "MEDIUM";
}

const FirebaseEmergency = {
    calculatePriority: calculatePriority,
    
    // ============================================
    // CREATE EMERGENCY
    // ============================================
    async createEmergency(userId, incidentType = null) {
        if (!firebaseReady || !userId || !db) {
            // Silent fail - Firebase not configured, using localStorage only
            return null;
        }
        
        try {
            const emergencyData = {
                userId: userId,
                incidentType: incidentType,
                priority: incidentType ? calculatePriority(incidentType) : "MEDIUM",
                location: "Upper Hinaplanon, Iligan City",
                coordinates: {
                    lat: 8.2290,
                    lng: 124.2460
                },
                status: "ACTIVE",
                startedAt: serverTimestamp(),
                endedAt: null,
                responderId: null,
                resolutionType: null,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            };
            
            const emergenciesRef = collection(db, 'emergencies');
            const docRef = await addDoc(emergenciesRef, emergencyData);
            
            console.log('🚨 Emergency created in Firebase:', docRef.id);
            return docRef.id;
        } catch (error) {
            console.error('Error creating emergency in Firebase:', error);
            return null;
        }
    },
    
    // ============================================
    // UPDATE EMERGENCY
    // ============================================
    async updateEmergency(emergencyId, updates) {
        if (!firebaseReady || !emergencyId || !db) {
            return false;
        }
        
        try {
            const emergencyRef = doc(db, 'emergencies', emergencyId);
            await updateDoc(emergencyRef, {
                ...updates,
                updatedAt: serverTimestamp()
            });
            console.log('Emergency updated in Firebase:', emergencyId);
            return true;
        } catch (error) {
            console.error('Error updating emergency in Firebase:', error);
            return false;
        }
    },
    
    // ============================================
    // RESOLVE EMERGENCY
    // ============================================
    async resolveEmergency(emergencyId, resolutionType = 'resolved', responderId = null) {
        if (!firebaseReady || !emergencyId || !db) {
            return false;
        }
        
        const updates = {
            status: "COMPLETED",
            endedAt: serverTimestamp(),
            resolutionType: resolutionType
        };
        
        if (responderId) {
            updates.responderId = responderId;
        }
        
        return await this.updateEmergency(emergencyId, updates);
    },
    
    // ============================================
    // CANCEL EMERGENCY
    // ============================================
    async cancelEmergency(emergencyId) {
        if (!firebaseReady || !emergencyId || !db) {
            return false;
        }
        
        return await this.updateEmergency(emergencyId, {
            status: "CANCELLED",
            endedAt: serverTimestamp()
        });
    },
    
    // ============================================
    // ACCEPT EMERGENCY (RESPONDER)
    // ============================================
    async acceptEmergency(emergencyId, responderId) {
        if (!firebaseReady || !emergencyId || !db) {
            return false;
        }
        
        return await this.updateEmergency(emergencyId, {
            responderId: responderId,
            status: "ACTIVE" // Ensure it stays active
        });
    },
    
    // ============================================
    // REAL-TIME LISTENERS
    // ============================================
    subscribeToActiveEmergencies(callback) {
        if (!firebaseReady || !db) {
            console.warn('Firebase not ready, cannot subscribe to emergencies');
            return null;
        }
        
        try {
            const emergenciesRef = collection(db, 'emergencies');
            const q = query(
                emergenciesRef,
                where('status', '==', 'ACTIVE')
            );
            
            return onSnapshot(q, (snapshot) => {
                const emergencies = [];
                snapshot.forEach(doc => {
                    emergencies.push({
                        id: doc.id,
                        ...doc.data()
                    });
                });
                callback(emergencies);
            }, (error) => {
                console.error('Error in active emergencies subscription:', error);
            });
        } catch (error) {
            console.error('Error setting up active emergencies subscription:', error);
            return null;
        }
    },
    
    subscribeToUserEmergencies(userId, callback) {
        if (!firebaseReady || !userId || !db) {
            return null;
        }
        
        try {
            const emergenciesRef = collection(db, 'emergencies');
            const q = query(
                emergenciesRef,
                where('userId', '==', userId),
                orderBy('startedAt', 'desc')
            );
            
            return onSnapshot(q, (snapshot) => {
                const emergencies = [];
                snapshot.forEach(doc => {
                    emergencies.push({
                        id: doc.id,
                        ...doc.data()
                    });
                });
                callback(emergencies);
            }, (error) => {
                console.error('Error in user emergencies subscription:', error);
            });
        } catch (error) {
            console.error('Error setting up user emergencies subscription:', error);
            return null;
        }
    },
    
    // ============================================
    // GET ACTIVE EMERGENCIES (ONE-TIME)
    // ============================================
    async getActiveEmergencies() {
        if (!firebaseReady || !db) {
            return [];
        }
        
        try {
            const emergenciesRef = collection(db, 'emergencies');
            const q = query(
                emergenciesRef,
                where('status', '==', 'ACTIVE')
            );
            
            const snapshot = await getDocs(q);
            const emergencies = [];
            snapshot.forEach(doc => {
                emergencies.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            return emergencies;
        } catch (error) {
            console.error('Error getting active emergencies:', error);
            return [];
        }
    },
    
    // ============================================
    // ADD VITAL DATA
    // ============================================
    async addVital(emergencyId, vitalData) {
        if (!firebaseReady || !emergencyId || !db) {
            return null;
        }
        
        try {
            const vitalsRef = collection(
                doc(db, 'emergencies', emergencyId),
                'vitals'
            );
            
            const vitalDoc = {
                ...vitalData,
                timestamp: serverTimestamp(),
                emergencyId: emergencyId
            };
            
            const docRef = await addDoc(vitalsRef, vitalDoc);
            return docRef.id;
        } catch (error) {
            console.error('Error adding vital data:', error);
            return null;
        }
    },
    
    // ============================================
    // ADD RESPONDER NOTE
    // ============================================
    async addResponderNote(emergencyId, responderId, note) {
        if (!firebaseReady || !emergencyId || !db) {
            return null;
        }
        
        try {
            const notesRef = collection(
                doc(db, 'emergencies', emergencyId),
                'responderNotes'
            );
            
            const noteDoc = {
                responderId: responderId,
                note: note,
                timestamp: serverTimestamp(),
                emergencyId: emergencyId
            };
            
            const docRef = await addDoc(notesRef, noteDoc);
            return docRef.id;
        } catch (error) {
            console.error('Error adding responder note:', error);
            return null;
        }
    }
};

// Make available globally for non-module scripts
window.FirebaseEmergency = FirebaseEmergency;

// Export for use in other modules
export default FirebaseEmergency;
