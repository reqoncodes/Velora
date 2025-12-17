// ============================================
// APP BOOTSTRAP
// ============================================
const App = {
    init() {
        console.log('App initialization started...');
        
        // Initialize router first (before anything else)
        Router.init();
        
        // Show login screen immediately (before async operations)
        Router.showScreen('login');
        console.log('Login screen should be visible now');
        
        // Initialize authentication
        Auth.init();
        
        // Initialize radar animation
        this.initRadarAnimation();
        
        // Initialize guidelines rotator
        if (typeof GuidelinesRotator !== 'undefined') {
            GuidelinesRotator.init();
        }
        
        // Initialize maps module
        if (typeof Maps !== 'undefined') {
            Maps.init();
        }
        
        console.log('VELORA - Emergency Response System - App Initialized');
        console.log('Emergency System ready');
        
        // Check Firebase status
        if (typeof window.firebaseDb !== 'undefined' && window.firebaseDb !== null) {
            console.log('Firebase integration: Active');
        } else {
            console.log('Firebase integration: Using localStorage only');
        }
    },
    
    initRadarAnimation() {
        const radarContainer = document.getElementById('radarContainer');
        let radarCircles = [];
        
        function createRadarCircle() {
            const circle = document.createElement('div');
            circle.className = 'radar-circle';
            
            // Random size between 100px and 400px
            const size = Math.random() * 300 + 100;
            circle.style.width = `${size}px`;
            circle.style.height = `${size}px`;
            
            // Random position
            const x = Math.random() * 100;
            const y = Math.random() * 100;
            circle.style.left = `${x}%`;
            circle.style.top = `${y}%`;
            
            // Random animation delay (0-2 seconds)
            const delay = Math.random() * 2;
            circle.style.animationDelay = `${delay}s`;
            
            // Random animation duration (3-5 seconds)
            const duration = Math.random() * 2 + 3;
            circle.style.animationDuration = `${duration}s`;
            
            radarContainer.appendChild(circle);
            radarCircles.push(circle);
            
            // Remove circle after animation completes
            setTimeout(() => {
                if (circle.parentNode) {
                    circle.parentNode.removeChild(circle);
                    radarCircles = radarCircles.filter(c => c !== circle);
                }
            }, (duration + delay) * 1000);
        }
        
        // Create initial radar circles
        const initialCount = Math.floor(Math.random() * 5) + 8;
        for (let i = 0; i < initialCount; i++) {
            setTimeout(() => createRadarCircle(), i * 500);
        }
        
        // Continuously create new circles
        setInterval(() => {
            if (radarCircles.length < 15) {
                createRadarCircle();
            }
        }, 2000);
    }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});

