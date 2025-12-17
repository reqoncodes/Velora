// ============================================
// GPS TRACKER RADAR ANIMATION
// ============================================
const Maps = {
    statusMapInitialized: false,
    radarAnimation: null,
    
    // Location coordinates (Upper Hinaplanon, Iligan City)
    location: {
        lat: 8.2290,
        lng: 124.2460,
        label: 'Upper Hinaplanon, Iligan City'
    },
    
    init() {
        // No API needed for radar animation
    },
    
    responderMapInitialized: false,
    
    initResponderMap() {
        const mapContainer = document.getElementById('responderMapContainer');
        if (!mapContainer) {
            console.warn('⚠️ Responder map container not found');
            return;
        }
        
        const canvas = document.getElementById('responderMapCanvas');
        if (!canvas) {
            console.warn('⚠️ Responder map canvas not found');
            return;
        }
        
        // Always reinitialize to ensure it's visible
        // Clear any existing animation
        if (this.responderRadarAnimation) {
            cancelAnimationFrame(this.responderRadarAnimation);
        }
        
        // Set canvas size
        const resizeCanvas = () => {
            canvas.width = mapContainer.clientWidth || 400;
            canvas.height = 300;
        };
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        
        // Initialize radar animation for responder
        this.initResponderRadarAnimation(canvas);
        
        // Mark as initialized
        this.responderMapInitialized = true;
        console.log('✅ GPS Radar initialized for responder');
    },
    
    initResponderRadarAnimation(canvas) {
        const ctx = canvas.getContext('2d');
        let angle = 0;
        
        const draw = () => {
            // Clear canvas
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // Draw dark background
            ctx.fillStyle = '#0a0e27';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            const centerX = canvas.width / 2;
            const centerY = canvas.height / 2;
            const radius = Math.min(canvas.width, canvas.height) / 2 - 20;
            
            // Draw circular grid
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.lineWidth = 1;
            for (let i = 1; i <= 3; i++) {
                ctx.beginPath();
                ctx.arc(centerX, centerY, (radius / 3) * i, 0, Math.PI * 2);
                ctx.stroke();
            }
            
            // Draw crosshair
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(centerX - radius, centerY);
            ctx.lineTo(centerX + radius, centerY);
            ctx.moveTo(centerX, centerY - radius);
            ctx.lineTo(centerX, centerY + radius);
            ctx.stroke();
            
            // Draw scanning sweep
            ctx.save();
            ctx.translate(centerX, centerY);
            ctx.rotate(angle);
            const gradient = ctx.createLinearGradient(0, 0, radius, 0);
            gradient.addColorStop(0, 'rgba(255, 23, 68, 0.3)');
            gradient.addColorStop(1, 'rgba(255, 23, 68, 0)');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, radius, -Math.PI / 6, Math.PI / 6);
            ctx.lineTo(0, 0);
            ctx.fill();
            ctx.restore();
            
            // Simulate GPS jitter for victim position (subtle movement)
            const jitterTime = Date.now() / 3000; // Slow jitter
            const jitterX = Math.sin(jitterTime) * 2 + Math.cos(jitterTime * 1.3) * 1.5;
            const jitterY = Math.cos(jitterTime * 0.8) * 2 + Math.sin(jitterTime * 1.1) * 1.5;
            
            // Draw victim marker (red) with GPS jitter
            const victimX = centerX + jitterX;
            const victimY = centerY + jitterY;
            
            // Draw coordinates label
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.font = '10px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`${this.location.lat.toFixed(2)}, ${this.location.lng.toFixed(2)}`, centerX, centerY + radius + 20);
            ctx.fillText('VICTIM LOCATION', centerX, centerY - radius - 15);
            
            // Outer glow for victim
            const victimGlow = ctx.createRadialGradient(victimX, victimY, 0, victimX, victimY, 15);
            victimGlow.addColorStop(0, 'rgba(255, 23, 68, 0.6)');
            victimGlow.addColorStop(0.5, 'rgba(255, 23, 68, 0.3)');
            victimGlow.addColorStop(1, 'rgba(255, 23, 68, 0)');
            ctx.fillStyle = victimGlow;
            ctx.beginPath();
            ctx.arc(victimX, victimY, 15, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#ff1744';
            ctx.beginPath();
            ctx.arc(victimX, victimY, 8, 0, Math.PI * 2);
            ctx.fill();
            
            // White border
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(victimX, victimY, 8, 0, Math.PI * 2);
            ctx.stroke();
            
            // Pulsing effect for victim
            const pulseRadius = 8 + Math.sin(Date.now() / 500) * 3;
            ctx.strokeStyle = 'rgba(255, 23, 68, 0.5)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(victimX, victimY, pulseRadius, 0, Math.PI * 2);
            ctx.stroke();
            
            // Draw responder marker (blue) - positioned slightly offset with subtle movement
            const responderJitterX = Math.sin(jitterTime * 0.7) * 1;
            const responderJitterY = Math.cos(jitterTime * 0.9) * 1;
            const responderX = centerX - 30 + responderJitterX;
            const responderY = centerY + 20 + responderJitterY;
            ctx.fillStyle = '#2196F3';
            ctx.beginPath();
            ctx.arc(responderX, responderY, 8, 0, Math.PI * 2);
            ctx.fill();
            
            // Pulsing effect for responder
            const responderPulseRadius = 8 + Math.sin(Date.now() / 600) * 3;
            ctx.strokeStyle = 'rgba(33, 150, 243, 0.5)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(responderX, responderY, responderPulseRadius, 0, Math.PI * 2);
            ctx.stroke();
            
            // Update angle for next frame
            angle += 0.02;
            if (angle > Math.PI * 2) {
                angle = 0;
            }
            
            this.responderRadarAnimation = requestAnimationFrame(draw);
        };
        
        // Start animation
        this.responderRadarAnimation = requestAnimationFrame(draw);
    },
    
    initStatusMap() {
        // Guard: Only initialize once
        if (this.statusMapInitialized) {
            return;
        }
        
        // Guard: Only initialize if emergency is active
        if (AppState.emergency.status !== "EMERGENCY") {
            return;
        }
        
        const mapContainer = document.getElementById('statusMapContainer');
        if (!mapContainer) {
            console.warn('Map container not found');
            this.showMapFallback();
            return;
        }
        
        // Hide fallback if it was showing
        const fallback = document.getElementById('mapFallback');
        if (fallback) {
            fallback.style.display = 'none';
        }
        
        // Show map container
        mapContainer.style.display = 'block';
        
        // Initialize radar animation
        this.initRadarAnimation();
        
        // Mark as initialized
        this.statusMapInitialized = true;
        
        console.log('GPS Tracker Radar initialized successfully');
    },
    
    initRadarAnimation() {
        const canvas = document.getElementById('radarCanvas');
        if (!canvas) {
            // Create canvas if it doesn't exist
            const mapContainer = document.getElementById('statusMapContainer');
            if (mapContainer) {
                const newCanvas = document.createElement('canvas');
                newCanvas.id = 'radarCanvas';
                newCanvas.width = mapContainer.offsetWidth || 400;
                newCanvas.height = 300;
                mapContainer.appendChild(newCanvas);
                this.startRadarAnimation(newCanvas);
            }
        } else {
            this.startRadarAnimation(canvas);
        }
    },
    
    startRadarAnimation(canvas) {
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        // Set canvas size
        const resizeCanvas = () => {
            const container = canvas.parentElement;
            if (container) {
                canvas.width = container.offsetWidth || 400;
                canvas.height = 300;
            }
        };
        
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        
        // Animation state
        let scanAngle = 0;
        let pulseRadius = 0;
        let pulseGrowing = true;
        
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const maxRadius = Math.min(centerX, centerY) - 20;
        
        const animate = () => {
            // Clear canvas
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // Draw dark background
            ctx.fillStyle = '#0a0e27';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            // Draw grid circles
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.lineWidth = 1;
            for (let i = 1; i <= 3; i++) {
                ctx.beginPath();
                ctx.arc(centerX, centerY, (maxRadius / 3) * i, 0, Math.PI * 2);
                ctx.stroke();
            }
            
            // Draw grid lines (crosshair)
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
            ctx.lineWidth = 1;
            // Horizontal line
            ctx.beginPath();
            ctx.moveTo(centerX - maxRadius, centerY);
            ctx.lineTo(centerX + maxRadius, centerY);
            ctx.stroke();
            // Vertical line
            ctx.beginPath();
            ctx.moveTo(centerX, centerY - maxRadius);
            ctx.lineTo(centerX, centerY + maxRadius);
            ctx.stroke();
            
            // Draw scanning sweep
            scanAngle += 0.02;
            if (scanAngle > Math.PI * 2) scanAngle = 0;
            
            const gradient = ctx.createLinearGradient(centerX, centerY, 
                centerX + Math.cos(scanAngle) * maxRadius, 
                centerY + Math.sin(scanAngle) * maxRadius);
            gradient.addColorStop(0, 'rgba(255, 23, 68, 0.3)');
            gradient.addColorStop(0.5, 'rgba(255, 23, 68, 0.1)');
            gradient.addColorStop(1, 'rgba(255, 23, 68, 0)');
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, maxRadius, scanAngle - 0.3, scanAngle + 0.3);
            ctx.closePath();
            ctx.fill();
            
            // Draw pulsing circles around center (location point)
            if (pulseGrowing) {
                pulseRadius += 2;
                if (pulseRadius >= 30) pulseGrowing = false;
            } else {
                pulseRadius -= 2;
                if (pulseRadius <= 10) pulseGrowing = true;
            }
            
            // Draw multiple pulse rings
            for (let i = 3; i >= 1; i--) {
                const ringRadius = pulseRadius + (i * 15);
                const opacity = 0.3 / i;
                ctx.strokeStyle = `rgba(255, 23, 68, ${opacity})`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(centerX, centerY, ringRadius, 0, Math.PI * 2);
                ctx.stroke();
            }
            
            // Draw center point (victim location)
            // Outer glow
            const glowGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 15);
            glowGradient.addColorStop(0, 'rgba(255, 23, 68, 0.8)');
            glowGradient.addColorStop(0.5, 'rgba(255, 23, 68, 0.4)');
            glowGradient.addColorStop(1, 'rgba(255, 23, 68, 0)');
            ctx.fillStyle = glowGradient;
            ctx.beginPath();
            ctx.arc(centerX, centerY, 15, 0, Math.PI * 2);
            ctx.fill();
            
            // Center dot
            ctx.fillStyle = '#ff1744';
            ctx.beginPath();
            ctx.arc(centerX, centerY, 6, 0, Math.PI * 2);
            ctx.fill();
            
            // White border
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(centerX, centerY, 6, 0, Math.PI * 2);
            ctx.stroke();
            
            // Draw location label
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 12px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('VICTIM LOCATION', centerX, centerY - 25);
            
            // Draw coordinates
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.font = '10px Inter, sans-serif';
            ctx.fillText(`${this.location.lat}, ${this.location.lng}`, centerX, centerY + 40);
            
            // Continue animation
            this.radarAnimation = requestAnimationFrame(animate);
        };
        
        animate();
    },
    
    showMapFallback() {
        const mapContainer = document.getElementById('statusMapContainer');
        const fallback = document.getElementById('mapFallback');
        
        if (mapContainer) {
            mapContainer.style.display = 'none';
        }
        
        if (fallback) {
            fallback.style.display = 'flex';
        }
    },
    
    destroy() {
        // Stop animation
        if (this.radarAnimation) {
            cancelAnimationFrame(this.radarAnimation);
            this.radarAnimation = null;
        }
        
        // Clear canvas if it exists
        const canvas = document.getElementById('radarCanvas');
        if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
        }
        
        // Hide map container
        const mapContainer = document.getElementById('statusMapContainer');
        if (mapContainer) {
            mapContainer.style.display = 'none';
        }
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Maps;
}
