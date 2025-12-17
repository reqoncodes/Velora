// ============================================
// VICTIM DASHBOARD LOGIC
// ============================================
const VictimDashboard = {
    healthData: {
        heartRate: 75,
        spO2: 98,
        temperature: 36.8
    },
    
    updateInterval: null,
    
    init() {
        // Update profile header
        this.updateProfileHeader();
        
        // Initialize emergency system
        if (typeof EmergencySystem !== 'undefined') {
            EmergencySystem.init();
        }
        
        console.log('Victim Dashboard initialized');
    },
    
    updateProfileHeader() {
        const usernameElement = document.getElementById('victimUsername');
        const roleElement = document.getElementById('victimRole');
        const statusElement = document.getElementById('victimStatus');
        
        if (usernameElement) {
            usernameElement.textContent = AppState.username || 'User';
        }
        
        if (roleElement) {
            roleElement.textContent = 'Victim';
        }
        
        if (statusElement) {
            statusElement.textContent = AppState.status;
        }
    },
    
    
    destroy() {
        // Clean up intervals
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = VictimDashboard;
}

