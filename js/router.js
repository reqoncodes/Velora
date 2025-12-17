// ============================================
// CLIENT-SIDE ROUTING
// ============================================
const Router = {
    currentScreen: null,
    
    // Screen elements
    screens: {
        login: null,
        'victim-dashboard': null,
        'responder-dashboard': null
    },
    
    init() {
        // Get screen elements
        this.screens.login = document.getElementById('loginScreen');
        this.screens['victim-dashboard'] = document.getElementById('victimDashboard');
        this.screens['responder-dashboard'] = document.getElementById('responderDashboard');
        
        // Hide all screens initially
        this.hideAllScreens();
    },
    
    hideAllScreens() {
        Object.values(this.screens).forEach(screen => {
            if (screen) {
                screen.style.display = 'none';
            }
        });
    },
    
    showScreen(screenName) {
        console.log(`Attempting to show screen: ${screenName}`);
        console.log('Available screens:', Object.keys(this.screens));
        
        // Hide all screens first
        this.hideAllScreens();
        
        // Show requested screen
        const screen = this.screens[screenName];
        if (screen) {
            screen.style.display = 'block';
            this.currentScreen = screenName;
            console.log(`✓ Successfully switched to screen: ${screenName}`);
            
            // Initialize victim dashboard if showing victim dashboard
            if (screenName === 'victim-dashboard') {
                if (typeof VictimDashboard !== 'undefined') {
                    VictimDashboard.init();
                }
                if (typeof HealthSummary !== 'undefined') {
                    HealthSummary.isDashboard = true;
                    HealthSummary.initDashboard();
                }
            }
            
            // Initialize responder system if showing responder dashboard
            if (screenName === 'responder-dashboard' && typeof ResponderSystem !== 'undefined') {
                ResponderSystem.init();
            }
        } else {
            console.error(`✗ Screen "${screenName}" not found`);
            console.error('Screen element:', screen);
            console.error('Available screens:', this.screens);
        }
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Router;
}

