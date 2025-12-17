// ============================================
// HEALTH GUIDELINES ROTATION
// ============================================
const GuidelinesRotator = {
    guidelines: [
        "Remain calm and assess your surroundings.",
        "Use SOS only in real emergencies.",
        "Ensure location services are enabled.",
        "Check breathing and consciousness before assisting.",
        "Stay in a safe location if possible.",
        "Provide clear information when reporting an emergency.",
        "Follow instructions from emergency responders.",
        "Keep emergency contacts updated and accessible."
    ],
    
    currentIndex: 0,
    rotationInterval: null,
    
    init() {
        const guidelineText = document.getElementById('guidelineText');
        if (!guidelineText) return;
        
        // Set initial guideline
        this.currentIndex = Math.floor(Math.random() * this.guidelines.length);
        guidelineText.textContent = this.guidelines[this.currentIndex];
        
        // Start rotation
        this.startRotation();
    },
    
    startRotation() {
        // Rotate every 6 seconds (randomized between 5-8 seconds)
        this.rotationInterval = setInterval(() => {
            this.rotateGuideline();
        }, 6000);
    },
    
    rotateGuideline() {
        const guidelineText = document.getElementById('guidelineText');
        if (!guidelineText) return;
        
        // Fade out
        guidelineText.classList.add('fade-out');
        
        setTimeout(() => {
            // Select new random guideline (avoid immediate repeat)
            let newIndex;
            do {
                newIndex = Math.floor(Math.random() * this.guidelines.length);
            } while (newIndex === this.currentIndex && this.guidelines.length > 1);
            
            this.currentIndex = newIndex;
            guidelineText.textContent = this.guidelines[this.currentIndex];
            
            // Fade in
            guidelineText.classList.remove('fade-out');
            guidelineText.classList.add('fade-in');
            
            // Remove fade-in class after animation
            setTimeout(() => {
                guidelineText.classList.remove('fade-in');
            }, 400);
        }, 400);
    },
    
    destroy() {
        if (this.rotationInterval) {
            clearInterval(this.rotationInterval);
            this.rotationInterval = null;
        }
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GuidelinesRotator;
}

