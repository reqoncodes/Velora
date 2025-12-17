// ============================================
// HEALTH SUMMARY SIMULATION
// ============================================
const HealthSummary = {
    healthData: {
        heartRate: 75,
        spO2: 98,
        temperature: 36.8
    },
    
    // Graph data arrays (last 50 data points ~60 seconds)
    graphData: {
        heartRate: [],
        spO2: [],
        temperature: []
    },
    
    // Graph canvases
    graphs: {
        heartRate: null,
        spO2: null,
        temperature: null
    },
    
    updateInterval: null,
    isDashboard: false,
    
    init() {
        // Only initialize for dashboard
        const dashboard = document.getElementById('victimDashboard');
        if (dashboard && dashboard.style.display !== 'none') {
            this.isDashboard = true;
            this.initDashboard();
        }
    },
    
    initDashboard() {
        // Initialize graph canvases
        this.initGraphs();
        
        // Initialize with random values
        this.generateHealthValues();
        this.updateDashboardDisplay();
        
        // Initialize graph data with current values
        this.initializeGraphData();
        
        // Update every 3-5 seconds (randomized)
        this.startUpdates();
    },
    
    initGraphs() {
        // Get canvas elements
        this.graphs.heartRate = document.getElementById('heartRateGraph');
        this.graphs.spO2 = document.getElementById('spO2Graph');
        this.graphs.temperature = document.getElementById('temperatureGraph');
        
        // Initialize canvas sizes and context
        [this.graphs.heartRate, this.graphs.spO2, this.graphs.temperature].forEach(canvas => {
            if (canvas) {
                // Set actual size
                canvas.width = 80;
                canvas.height = 40;
                // Set display size (CSS)
                canvas.style.width = '80px';
                canvas.style.height = '40px';
            }
        });
    },
    
    initializeGraphData() {
        // Fill initial data arrays with current values
        const initialHeartRate = this.healthData.heartRate;
        const initialSpO2 = this.healthData.spO2;
        const initialTemperature = parseFloat(this.healthData.temperature);
        
        // Fill with 50 points of initial value (with slight variation for visual interest)
        for (let i = 0; i < 50; i++) {
            // Add small random variation to make graph look more realistic
            const heartRateVariation = initialHeartRate + (Math.random() * 2 - 1);
            const spO2Variation = initialSpO2 + (Math.random() * 0.5 - 0.25);
            const tempVariation = initialTemperature + (Math.random() * 0.1 - 0.05);
            
            this.graphData.heartRate.push(Math.max(70, Math.min(85, heartRateVariation)));
            this.graphData.spO2.push(Math.max(96, Math.min(99, spO2Variation)));
            this.graphData.temperature.push(Math.max(36.5, Math.min(37.2, tempVariation)));
        }
        
        // Draw initial graphs
        this.drawAllGraphs();
    },
    
    generateHealthValues() {
        // Heart Rate: 70-85 bpm
        this.healthData.heartRate = Math.floor(Math.random() * 16) + 70;
        
        // SpO2: 96-99%
        this.healthData.spO2 = Math.floor(Math.random() * 4) + 96;
        
        // Temperature: 36.5-37.2°C
        this.healthData.temperature = (Math.random() * 0.7 + 36.5).toFixed(1);
    },
    
    startUpdates() {
        // Clear any existing interval
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
        }
        
        // Schedule next update (3-5 seconds)
        const scheduleNext = () => {
            const delay = Math.random() * 2000 + 3000; // 3000-5000ms
            this.updateInterval = setTimeout(() => {
                this.generateHealthValues();
                this.updateDashboardDisplay();
                scheduleNext();
            }, delay);
        };
        
        scheduleNext();
    },
    
    updateDashboardDisplay() {
        const heartRateElement = document.getElementById('dashboardHeartRate');
        const spO2Element = document.getElementById('dashboardSpO2');
        const temperatureElement = document.getElementById('dashboardTemperature');
        
        if (heartRateElement) {
            this.animateValue(heartRateElement, this.healthData.heartRate, true);
        }
        
        if (spO2Element) {
            this.animateValue(spO2Element, this.healthData.spO2, true);
        }
        
        if (temperatureElement) {
            this.animateValue(temperatureElement, parseFloat(this.healthData.temperature), false);
        }
        
        // Update graph data
        this.updateGraphData();
        this.drawAllGraphs();
    },
    
    updateGraphData() {
        // Add new values to graph data arrays
        this.graphData.heartRate.push(this.healthData.heartRate);
        this.graphData.spO2.push(this.healthData.spO2);
        this.graphData.temperature.push(parseFloat(this.healthData.temperature));
        
        // Keep only last 50 points (sliding window)
        if (this.graphData.heartRate.length > 50) {
            this.graphData.heartRate.shift();
        }
        if (this.graphData.spO2.length > 50) {
            this.graphData.spO2.shift();
        }
        if (this.graphData.temperature.length > 50) {
            this.graphData.temperature.shift();
        }
    },
    
    drawAllGraphs() {
        // Draw heart rate graph (red)
        if (this.graphs.heartRate) {
            this.drawMiniGraph(
                this.graphs.heartRate,
                this.graphData.heartRate,
                '#ff1744',
                70,
                85
            );
        }
        
        // Draw SpO2 graph (cyan/light blue)
        if (this.graphs.spO2) {
            this.drawMiniGraph(
                this.graphs.spO2,
                this.graphData.spO2,
                '#00e5ff',
                95,
                99
            );
        }
        
        // Draw temperature graph (orange)
        if (this.graphs.temperature) {
            this.drawMiniGraph(
                this.graphs.temperature,
                this.graphData.temperature,
                '#ff9800',
                36.5,
                37.2
            );
        }
    },
    
    drawMiniGraph(canvas, data, color, minValue, maxValue) {
        if (!canvas || !data || data.length === 0) return;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        const width = canvas.width;
        const height = canvas.height;
        const padding = 4;
        const graphWidth = width - (padding * 2);
        const graphHeight = height - (padding * 2);
        
        // Clear canvas
        ctx.clearRect(0, 0, width, height);
        
        // Calculate value range
        const range = maxValue - minValue;
        const paddingRange = range * 0.1; // 10% padding on top and bottom
        
        // Draw smooth line
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        // Add subtle glow
        ctx.shadowBlur = 2;
        ctx.shadowColor = color;
        
        // Handle single data point
        if (data.length === 1) {
            const normalizedValue = (data[0] - minValue + paddingRange) / (range + paddingRange * 2);
            const y = padding + graphHeight - (normalizedValue * graphHeight);
            ctx.moveTo(padding, y);
            ctx.lineTo(width - padding, y);
        } else {
            // Draw line through all points
            data.forEach((value, index) => {
                const x = padding + (index / (data.length - 1)) * graphWidth;
                const normalizedValue = (value - minValue + paddingRange) / (range + paddingRange * 2);
                const y = padding + graphHeight - (normalizedValue * graphHeight);
                
                if (index === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            });
        }
        
        ctx.stroke();
        
        // Reset shadow
        ctx.shadowBlur = 0;
    },
    
    animateValue(element, newValue, isInteger) {
        const oldValue = parseFloat(element.textContent) || 0;
        const difference = newValue - oldValue;
        const duration = 500;
        const steps = 20;
        const stepValue = difference / steps;
        const stepDuration = duration / steps;
        
        // Add updating class for visual feedback
        element.classList.add('updating');
        
        let currentStep = 0;
        const interval = setInterval(() => {
            currentStep++;
            const currentValue = oldValue + (stepValue * currentStep);
            
            if (currentStep >= steps) {
                element.textContent = isInteger 
                    ? Math.round(newValue) 
                    : parseFloat(newValue).toFixed(1);
                element.classList.remove('updating');
                clearInterval(interval);
            } else {
                element.textContent = isInteger
                    ? Math.round(currentValue)
                    : currentValue.toFixed(1);
            }
        }, stepDuration);
    },
    
    destroy() {
        if (this.updateInterval) {
            clearTimeout(this.updateInterval);
            this.updateInterval = null;
        }
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = HealthSummary;
}

