// ============================================
// ANALYTICS DASHBOARD
// ============================================
const AnalyticsDashboard = {
    currentFilters: {
        timeRange: 'all',
        status: 'all'
    },
    
    load() {
        console.log('Analytics Dashboard loading...');
        this.initFilters();
        this.calculateAndDisplay();
    },
    
    initFilters() {
        const timeRangeFilter = document.getElementById('timeRangeFilter');
        const statusFilter = document.getElementById('statusFilter');
        
        // Remove old listeners by cloning
        if (timeRangeFilter) {
            const newFilter = timeRangeFilter.cloneNode(true);
            timeRangeFilter.parentNode.replaceChild(newFilter, timeRangeFilter);
            newFilter.value = this.currentFilters.timeRange;
            newFilter.addEventListener('change', (e) => {
                this.currentFilters.timeRange = e.target.value;
                this.calculateAndDisplay();
            });
        }
        
        if (statusFilter) {
            const newFilter = statusFilter.cloneNode(true);
            statusFilter.parentNode.replaceChild(newFilter, statusFilter);
            newFilter.value = this.currentFilters.status;
            newFilter.addEventListener('change', (e) => {
                this.currentFilters.status = e.target.value;
                this.calculateAndDisplay();
            });
        }
    },
    
    getFilteredData() {
        let data = [...AppState.emergencyHistory];
        
        // Filter by time range
        if (this.currentFilters.timeRange !== 'all') {
            const now = new Date();
            const cutoff = new Date();
            
            if (this.currentFilters.timeRange === '24h') {
                cutoff.setHours(now.getHours() - 24);
            } else if (this.currentFilters.timeRange === '7d') {
                cutoff.setDate(now.getDate() - 7);
            }
            
            data = data.filter(entry => {
                const entryDate = new Date(entry.startedAt);
                return entryDate >= cutoff;
            });
        }
        
        // Filter by status
        if (this.currentFilters.status !== 'all') {
            data = data.filter(entry => entry.status === this.currentFilters.status);
        }
        
        return data;
    },
    
    calculateAndDisplay() {
        const data = this.getFilteredData();
        
        this.calculateStats(data);
        this.groupByIncidentType(data);
        this.calculateResponseTimes(data);
        this.groupByTimeOfDay(data);
        this.displayLocationActivity(data);
        this.displayRecentActivity(data);
    },
    
    calculateStats(data) {
        const total = data.length;
        const active = data.filter(e => e.status === 'ACTIVE').length;
        const resolved = data.filter(e => e.status === 'COMPLETED').length;
        const cancelled = data.filter(e => e.status === 'CANCELLED').length;
        
        this.animateValue('totalEmergencies', total);
        this.animateValue('activeEmergencies', active);
        this.animateValue('resolvedEmergencies', resolved);
        this.animateValue('cancelledEmergencies', cancelled);
    },
    
    groupByIncidentType(data) {
        const typeCounts = {};
        const incidentTypes = ['Accident', 'Chest Pain', 'Breathing Difficulty', 'Unconsciousness', 'Other'];
        
        // Initialize counts
        incidentTypes.forEach(type => {
            typeCounts[type] = 0;
        });
        
        // Count occurrences
        data.forEach(entry => {
            const type = entry.incidentType || 'Other';
            if (incidentTypes.includes(type)) {
                typeCounts[type]++;
            } else {
                typeCounts['Other']++;
            }
        });
        
        // Check if we have data
        const hasData = Object.values(typeCounts).some(count => count > 0);
        const emptyState = document.getElementById('incidentTypeEmpty');
        const canvas = document.getElementById('incidentTypeCanvas');
        
        if (!hasData) {
            if (emptyState) emptyState.style.display = 'block';
            if (canvas) canvas.style.display = 'none';
            return;
        }
        
        if (emptyState) emptyState.style.display = 'none';
        if (canvas) canvas.style.display = 'block';
        
        this.drawIncidentTypeChart(typeCounts, incidentTypes);
    },
    
    drawIncidentTypeChart(typeCounts, types) {
        const canvas = document.getElementById('incidentTypeCanvas');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const container = canvas.parentElement;
        
        // Set canvas size
        canvas.width = container.clientWidth || 400;
        canvas.height = 250;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        const maxValue = Math.max(...Object.values(typeCounts));
        const barWidth = (canvas.width - 80) / types.length;
        const maxBarHeight = canvas.height - 60;
        const colors = ['#ff1744', '#2196F3', '#00e676', '#ff9800', '#9c27b0'];
        
        types.forEach((type, index) => {
            const count = typeCounts[type];
            const barHeight = maxValue > 0 ? (count / maxValue) * maxBarHeight : 0;
            const x = 40 + (index * barWidth);
            const y = canvas.height - 40 - barHeight;
            
            // Draw bar
            ctx.fillStyle = colors[index % colors.length];
            ctx.fillRect(x, y, barWidth - 10, barHeight);
            
            // Draw value on top
            if (count > 0) {
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 12px Inter, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(count.toString(), x + (barWidth - 10) / 2, y - 5);
            }
            
            // Draw label
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.font = '10px Inter, sans-serif';
            ctx.textAlign = 'center';
            const labelY = canvas.height - 20;
            const words = type.split(' ');
            words.forEach((word, i) => {
                ctx.fillText(word, x + (barWidth - 10) / 2, labelY + (i * 12));
            });
        });
    },
    
    calculateResponseTimes(data) {
        const completed = data.filter(e => e.status === 'COMPLETED' && e.endedAt && e.startedAt);
        
        const emptyState = document.getElementById('responseTimeEmpty');
        const statsContainer = document.getElementById('responseTimeStats');
        
        if (completed.length === 0) {
            if (emptyState) emptyState.style.display = 'block';
            if (statsContainer) statsContainer.style.display = 'none';
            return;
        }
        
        if (emptyState) emptyState.style.display = 'none';
        if (statsContainer) statsContainer.style.display = 'block';
        
        const responseTimes = completed.map(entry => {
            const start = new Date(entry.startedAt);
            const end = new Date(entry.endedAt);
            return (end - start) / 60000; // Convert to minutes
        });
        
        const avg = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
        const fastest = Math.min(...responseTimes);
        const slowest = Math.max(...responseTimes);
        
        document.getElementById('avgResponseTime').textContent = this.formatMinutes(avg);
        document.getElementById('fastestResponseTime').textContent = this.formatMinutes(fastest);
        document.getElementById('slowestResponseTime').textContent = this.formatMinutes(slowest);
    },
    
    formatMinutes(minutes) {
        if (minutes < 1) {
            return '< 1 min';
        } else if (minutes < 60) {
            return `${Math.round(minutes)} min`;
        } else {
            const hours = Math.floor(minutes / 60);
            const mins = Math.round(minutes % 60);
            return `${hours}h ${mins}m`;
        }
    },
    
    groupByTimeOfDay(data) {
        const timeGroups = {
            morning: 0,
            afternoon: 0,
            evening: 0,
            night: 0
        };
        
        data.forEach(entry => {
            const date = new Date(entry.startedAt);
            const hour = date.getHours();
            
            if (hour >= 6 && hour < 12) {
                timeGroups.morning++;
            } else if (hour >= 12 && hour < 18) {
                timeGroups.afternoon++;
            } else if (hour >= 18 && hour < 24) {
                timeGroups.evening++;
            } else {
                timeGroups.night++;
            }
        });
        
        const hasData = Object.values(timeGroups).some(count => count > 0);
        const emptyState = document.getElementById('timeOfDayEmpty');
        const barsContainer = document.getElementById('timeOfDayBars');
        
        if (!hasData) {
            if (emptyState) emptyState.style.display = 'block';
            if (barsContainer) barsContainer.style.display = 'none';
            return;
        }
        
        if (emptyState) emptyState.style.display = 'none';
        if (barsContainer) barsContainer.style.display = 'block';
        
        const maxCount = Math.max(...Object.values(timeGroups));
        
        this.updateTimeBar('morning', timeGroups.morning, maxCount);
        this.updateTimeBar('afternoon', timeGroups.afternoon, maxCount);
        this.updateTimeBar('evening', timeGroups.evening, maxCount);
        this.updateTimeBar('night', timeGroups.night, maxCount);
    },
    
    updateTimeBar(period, count, maxCount) {
        const bar = document.getElementById(`${period}Bar`);
        const value = document.getElementById(`${period}Value`);
        
        if (bar && value) {
            const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
            bar.style.width = `${percentage}%`;
            bar.setAttribute('data-count', count);
            value.textContent = count;
        }
    },
    
    displayLocationActivity(data) {
        const hasData = data.length > 0;
        const emptyState = document.getElementById('locationActivityEmpty');
        const visual = document.getElementById('locationActivityVisual');
        
        if (!hasData) {
            if (emptyState) emptyState.style.display = 'block';
            if (visual) visual.style.display = 'none';
            return;
        }
        
        if (emptyState) emptyState.style.display = 'none';
        if (visual) visual.style.display = 'block';
        
        // Update density value
        const densityValue = document.getElementById('locationDensityValue');
        if (densityValue) {
            densityValue.textContent = data.length;
        }
        
        // Draw location activity canvas
        this.drawLocationActivity(data);
    },
    
    drawLocationActivity(data) {
        const canvas = document.getElementById('locationActivityCanvas');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const container = canvas.parentElement;
        
        canvas.width = container.clientWidth || 400;
        canvas.height = 200;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw background
        ctx.fillStyle = '#0a0e27';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Draw grid
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = (canvas.height / 4) * i;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
        }
        for (let i = 0; i <= 4; i++) {
            const x = (canvas.width / 4) * i;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
        }
        
        // Draw activity dots (simulated clustering)
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const density = Math.min(data.length, 20); // Cap at 20 for visual clarity
        
        for (let i = 0; i < density; i++) {
            // Simulate clustering around center with some spread
            const angle = (Math.PI * 2 * i) / density;
            const radius = 30 + Math.random() * 40;
            const x = centerX + Math.cos(angle) * radius + (Math.random() - 0.5) * 20;
            const y = centerY + Math.sin(angle) * radius + (Math.random() - 0.5) * 20;
            
            // Draw dot with glow
            const alpha = 0.3 + (Math.random() * 0.4);
            ctx.fillStyle = `rgba(255, 23, 68, ${alpha})`;
            ctx.beginPath();
            ctx.arc(x, y, 4 + Math.random() * 3, 0, Math.PI * 2);
            ctx.fill();
            
            // Outer glow
            ctx.strokeStyle = `rgba(255, 23, 68, ${alpha * 0.5})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(x, y, 6 + Math.random() * 2, 0, Math.PI * 2);
            ctx.stroke();
        }
    },
    
    displayRecentActivity(data) {
        // Get last 5 emergencies, sorted by most recent
        const recent = [...data]
            .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt))
            .slice(0, 5);
        
        const emptyState = document.getElementById('recentActivityEmpty');
        const list = document.getElementById('recentActivityList');
        
        if (recent.length === 0) {
            if (emptyState) emptyState.style.display = 'block';
            if (list) list.style.display = 'none';
            return;
        }
        
        if (emptyState) emptyState.style.display = 'none';
        if (list) list.style.display = 'block';
        
        list.innerHTML = '';
        
        recent.forEach(entry => {
            const item = document.createElement('div');
            item.className = 'recent-activity-item';
            
            const time = new Date(entry.startedAt);
            const timeStr = time.toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            
            const statusClass = entry.status === 'ACTIVE' ? 'status-active' : 
                               entry.status === 'COMPLETED' ? 'status-resolved' : 'status-cancelled';
            const statusText = entry.status === 'ACTIVE' ? 'Active' :
                              entry.status === 'COMPLETED' ? 'Resolved' : 'Cancelled';
            
            item.innerHTML = `
                <div class="activity-info">
                    <div class="activity-type">${entry.incidentType || 'Emergency'}</div>
                    <div class="activity-time">${timeStr}</div>
                </div>
                <div class="activity-status ${statusClass}">${statusText}</div>
            `;
            
            list.appendChild(item);
        });
    },
    
    animateValue(elementId, targetValue) {
        const element = document.getElementById(elementId);
        if (!element) return;
        
        const startValue = parseInt(element.textContent) || 0;
        const duration = 1000; // 1 second
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Easing function
            const easeOut = 1 - Math.pow(1 - progress, 3);
            const currentValue = Math.round(startValue + (targetValue - startValue) * easeOut);
            
            element.textContent = currentValue;
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                element.textContent = targetValue;
            }
        };
        
        animate();
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AnalyticsDashboard;
}

