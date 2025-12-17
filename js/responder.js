// ============================================
// RESPONDER SYSTEM
// ============================================
const ResponderSystem = {
    currentTrackingStep: -1, // -1: Alert Received, 0: Accepted, 1: En Route, 2: On Scene, 3: Resolved
    mapInitialized: false,
    healthUpdateInterval: null,
    timeElapsedInterval: null,
    currentEmergencyId: null,
    notes: [],
    activeEmergenciesUnsubscribe: null, // Firebase real-time listener
    
    init() {
        console.log('Responder System initialized');
        // Set initial availability from state
        const availabilityToggle = document.getElementById('responderAvailabilityToggle');
        if (availabilityToggle) {
            availabilityToggle.checked = AppState.responderState.isAvailable;
        }
        // Set username if available
        const usernameElement = document.getElementById('responderUsername');
        if (usernameElement && AppState.username) {
            usernameElement.textContent = AppState.username;
        }
        
        // Set up real-time listener for active emergencies (non-blocking)
        if (typeof FirebaseEmergency !== 'undefined') {
            this.setupActiveEmergenciesListener();
        }
        
        this.loadResponderDashboard();
        this.initNavigation();
        this.initSettings();
        this.updateAvailabilityStatus();
    },
    
    setupActiveEmergenciesListener() {
        // Clean up existing listener
        if (this.activeEmergenciesUnsubscribe) {
            this.activeEmergenciesUnsubscribe();
            this.activeEmergenciesUnsubscribe = null;
        }
        
        // Set up real-time listener
        if (typeof FirebaseEmergency !== 'undefined') {
            this.activeEmergenciesUnsubscribe = FirebaseEmergency.subscribeToActiveEmergencies((emergencies) => {
                console.log('🔥 Active emergencies updated (real-time):', emergencies);
                // Store active emergencies for responder dashboard
                // Don't overwrite AppState.emergencyHistory completely - merge instead
                const activeIds = new Set(emergencies.map(e => e.id));
                // Remove old active emergencies from AppState
                AppState.emergencyHistory = AppState.emergencyHistory.filter(e => e.status !== 'ACTIVE' || activeIds.has(e.id));
                // Add/update new active emergencies
                emergencies.forEach(emergency => {
                    const existing = AppState.emergencyHistory.findIndex(e => e.id === emergency.id);
                    if (existing >= 0) {
                        AppState.emergencyHistory[existing] = emergency;
                    } else {
                        AppState.emergencyHistory.push(emergency);
                    }
                });
                // Reload dashboard
                this.loadResponderDashboard();
            });
        }
    },
    
    // Load responder dashboard with active emergencies
    async loadResponderDashboard() {
        const emergenciesList = document.getElementById('activeEmergenciesList');
        const emptyState = document.getElementById('responderEmptyState');
        
        if (!emergenciesList || !emptyState) return;
        
        // Clear existing list
        emergenciesList.innerHTML = '';
        
        // Try to get active emergencies from Firebase first
        let activeEmergencies = [];
        if (typeof FirebaseEmergency !== 'undefined') {
            try {
                activeEmergencies = await FirebaseEmergency.getActiveEmergencies();
                console.log('Loaded active emergencies from Firebase:', activeEmergencies);
            } catch (error) {
                console.error('Error loading active emergencies from Firebase:', error);
            }
        }
        
        // NO localStorage fallback - Firestore is the single source of truth
        // If Firebase is not available or empty, show empty state
        if (activeEmergencies.length === 0) {
            console.log('📭 No active emergencies found in Firestore');
            emptyState.style.display = 'block';
            emergenciesList.style.display = 'none';
            return;
        }
        
        if (activeEmergencies.length === 0) {
            emptyState.style.display = 'block';
            emergenciesList.style.display = 'none';
            return;
        }
        
        emptyState.style.display = 'none';
        emergenciesList.style.display = 'block';
        
        // Sort by start time (oldest first - prioritize older emergencies)
        const sortedEmergencies = activeEmergencies.sort((a, b) => {
            const dateA = a.startedAt?.toDate ? a.startedAt.toDate() : new Date(a.startedAt);
            const dateB = b.startedAt?.toDate ? b.startedAt.toDate() : new Date(b.startedAt);
            return dateA - dateB;
        });
        
        // Create emergency cards
        sortedEmergencies.forEach(emergency => {
            const card = this.createEmergencyCard(emergency);
            emergenciesList.appendChild(card);
        });
    },
    
    createEmergencyCard(emergency) {
        const card = document.createElement('div');
        card.className = 'emergency-card';
        
        const timeElapsed = this.formatTimeElapsed(emergency.startedAt);
        const incidentType = emergency.incidentType || 'Emergency';
        
        card.innerHTML = `
            <div class="emergency-card-header">
                <div class="emergency-card-title">
                    <span class="emergency-incident-type">${incidentType}</span>
                    <span class="emergency-status-badge status-active">ACTIVE</span>
                </div>
            </div>
            <div class="emergency-card-body">
                <div class="emergency-detail">
                    <span class="emergency-label">Location:</span>
                    <span class="emergency-value">${emergency.location || 'Upper Hinaplanon, Iligan City'}</span>
                </div>
                <div class="emergency-detail">
                    <span class="emergency-label">Time Elapsed:</span>
                    <span class="emergency-value">${timeElapsed}</span>
                </div>
            </div>
            <div class="emergency-card-actions">
                <button class="btn btn-primary" data-emergency-id="${emergency.id}" data-action="accept">Accept</button>
                <button class="btn btn-secondary" data-emergency-id="${emergency.id}" data-action="view">View</button>
            </div>
        `;
        
        // Add event listeners
        const acceptBtn = card.querySelector('[data-action="accept"]');
        const viewBtn = card.querySelector('[data-action="view"]');
        
        acceptBtn.addEventListener('click', () => {
            this.acceptEmergency(emergency.id);
        });
        
        viewBtn.addEventListener('click', () => {
            this.viewEmergency(emergency.id);
        });
        
        return card;
    },
    
    formatTimeElapsed(timestamp) {
        if (!timestamp) return 'Just now';
        
        const now = new Date();
        let start;
        
        // Handle Firestore Timestamp
        if (timestamp && typeof timestamp.toDate === 'function') {
            start = timestamp.toDate();
        } else if (timestamp && timestamp.seconds) {
            start = new Date(timestamp.seconds * 1000);
        } else {
            start = new Date(timestamp);
        }
        
        const diffMs = now - start;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);
        
        if (diffMins < 1) {
            return 'Just now';
        } else if (diffMins < 60) {
            return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
        } else if (diffHours < 24) {
            return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
        } else {
            return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
        }
    },
    
    async acceptEmergency(emergencyId) {
        // Update responder state
        AppState.responderState.activeEmergencyId = emergencyId;
        AppState.responderState.isAvailable = false;
        
        // Update emergency in Firestore (fire-and-forget)
        if (typeof FirebaseEmergency !== 'undefined' && AppState.username) {
            FirebaseEmergency.acceptEmergency(emergencyId, AppState.username).then(success => {
                if (success) {
                    console.log('✅ Emergency accepted in Firestore');
                } else {
                    console.error('❌ Failed to accept emergency in Firestore');
                }
            }).catch(err => {
                console.error('❌ Error accepting emergency in Firestore:', err);
            });
        }
        
        // Update availability status
        this.updateAvailabilityStatus();
        
        // Update timeline to accepted
        this.currentTrackingStep = 0;
        
        // Navigate to tracking screen
        this.showScreen('responder-tracking');
        
        // Load tracking screen
        this.loadTrackingScreen(emergencyId);
        
        console.log('Emergency accepted:', emergencyId);
    },
    
    viewEmergency(emergencyId) {
        // Navigate to tracking screen in view-only mode
        this.showScreen('responder-tracking');
        this.loadTrackingScreen(emergencyId, true);
    },
    
    async loadTrackingScreen(emergencyId, viewOnly = false) {
        console.log('📍 Loading tracking screen for emergency:', emergencyId);
        
        // Find emergency from AppState first
        let emergency = AppState.emergencyHistory.find(e => e.id === emergencyId);
        
        // If not found, try to get from Firebase
        if (!emergency && typeof FirebaseEmergency !== 'undefined') {
            console.log('Emergency not in AppState, fetching from Firebase...');
            try {
                const activeEmergencies = await FirebaseEmergency.getActiveEmergencies();
                emergency = activeEmergencies.find(e => e.id === emergencyId);
                if (emergency) {
                    // Add to AppState for future reference
                    AppState.emergencyHistory.push(emergency);
                    console.log('✅ Emergency loaded from Firebase:', emergency);
                }
            } catch (error) {
                console.error('Error fetching emergency from Firebase:', error);
            }
        }
        
        if (!emergency) {
            console.error('❌ Emergency not found:', emergencyId);
            console.log('Available emergencies in AppState:', AppState.emergencyHistory.map(e => ({ id: e.id, status: e.status })));
            return;
        }
        
        console.log('✅ Emergency found:', emergency);
        
        this.currentEmergencyId = emergencyId;
        
        // Update header and victim status
        const trackingType = document.getElementById('trackingEmergencyType');
        if (trackingType) {
            trackingType.textContent = emergency.incidentType || 'Active Emergency';
        }
        
        const incidentReason = document.getElementById('trackingIncidentReason');
        if (incidentReason) {
            // Show reason if available, otherwise show incident type
            incidentReason.textContent = emergency.reason || emergency.incidentType || 'Emergency';
        }
        
        // Update vitals display if available from Firestore
        if (emergency.vitals) {
            const hrElement = document.getElementById('responderHeartRate');
            const spO2Element = document.getElementById('responderSpO2');
            const tempElement = document.getElementById('responderTemperature');
            
            if (hrElement && emergency.vitals.heartRate) {
                hrElement.textContent = Math.round(emergency.vitals.heartRate);
            }
            if (spO2Element && emergency.vitals.oxygen) {
                spO2Element.textContent = Math.round(emergency.vitals.oxygen);
            }
            if (tempElement && emergency.vitals.temperature) {
                tempElement.textContent = parseFloat(emergency.vitals.temperature).toFixed(1);
            }
        }
        
        // Update time elapsed
        this.updateTimeElapsed(emergency.startedAt);
        this.startTimeElapsedUpdates(emergency.startedAt);
        
        // Initialize health vitals
        this.initHealthVitals();
        
        // Initialize GPS radar map (reinitialize each time to ensure it's visible)
        if (typeof Maps !== 'undefined') {
            // Reset map initialization flag to allow reinitialization
            Maps.responderMapInitialized = false;
            // Small delay to ensure DOM is ready
            setTimeout(() => {
                Maps.initResponderMap();
                this.mapInitialized = true;
                console.log('✅ GPS Radar initialized on responder tracking screen');
            }, 100);
        } else {
            console.warn('⚠️ Maps module not available');
        }
        
        // Check if this emergency is accepted by current responder
        const isAccepted = AppState.responderState.activeEmergencyId === emergencyId;
        
        // Reset timeline based on acceptance
        if (isAccepted && !viewOnly) {
            this.currentTrackingStep = 0; // Start from accepted
        } else {
            this.currentTrackingStep = -1; // Alert Received (view only)
        }
        this.updateTimeline();
        
        // Show/hide action buttons based on state
        this.updateActionButtons(viewOnly || !isAccepted);
        
        // Initialize action buttons
        this.initTrackingButtons(emergencyId);
        
        // Initialize notes
        this.initNotes();
    },
    
    updateTimeline() {
        const steps = [
            { id: 'timelineAlertReceived', step: -1, defaultIcon: '📡' },
            { id: 'timelineAccepted', step: 0, defaultIcon: '✓' },
            { id: 'timelineEnRoute', step: 1, defaultIcon: '→' },
            { id: 'timelineOnScene', step: 2, defaultIcon: '📍' },
            { id: 'timelineResolved', step: 3, defaultIcon: '✓' }
        ];
        
        steps.forEach(({ id, step, defaultIcon }) => {
            const stepElement = document.getElementById(id);
            if (!stepElement) return;
            
            const icon = stepElement.querySelector('.step-icon');
            const marker = stepElement.querySelector('.step-marker');
            
            if (!icon || !marker) return;
            
            // Reset icon to default
            icon.textContent = defaultIcon;
            
            // Remove all glow classes
            marker.classList.remove('active', 'completed', 'upcoming', 'glowing');
            icon.classList.remove('completed');
            
            if (this.currentTrackingStep < 0) {
                // Alert Received - show as first step
                if (step === -1) {
                    marker.classList.add('active', 'glowing');
                } else {
                    marker.classList.add('upcoming');
                }
            } else if (step < this.currentTrackingStep) {
                // Completed steps - solid glow
                icon.classList.add('completed');
                marker.classList.add('completed');
                icon.textContent = '✓';
            } else if (step === this.currentTrackingStep) {
                // Current step - bright pulsing glow
                marker.classList.add('active', 'glowing');
            } else {
                // Upcoming steps - dimmed
                marker.classList.add('upcoming');
            }
        });
    },
    
    updateActionButtons(viewOnly) {
        const acceptBtn = document.getElementById('acceptEmergencyBtn');
        const enRouteBtn = document.getElementById('markEnRouteBtn');
        const onSceneBtn = document.getElementById('markOnSceneBtn');
        const resolveBtn = document.getElementById('resolveEmergencyBtn');
        
        if (viewOnly || AppState.responderState.activeEmergencyId === null) {
            // View only mode or not accepted - show accept button only
            if (acceptBtn) acceptBtn.style.display = 'block';
            if (enRouteBtn) enRouteBtn.style.display = 'none';
            if (onSceneBtn) onSceneBtn.style.display = 'none';
            if (resolveBtn) resolveBtn.style.display = 'none';
            return;
        }
        
        // Hide accept button if already accepted
        if (acceptBtn) acceptBtn.style.display = 'none';
        
        // Show appropriate button based on current step
        if (this.currentTrackingStep === 0) {
            // Just accepted - show "Mark En Route"
            if (enRouteBtn) enRouteBtn.style.display = 'block';
            if (onSceneBtn) onSceneBtn.style.display = 'none';
            if (resolveBtn) resolveBtn.style.display = 'none';
        } else if (this.currentTrackingStep === 1) {
            // En route - show "Mark On Scene"
            if (enRouteBtn) enRouteBtn.style.display = 'none';
            if (onSceneBtn) onSceneBtn.style.display = 'block';
            if (resolveBtn) resolveBtn.style.display = 'none';
        } else if (this.currentTrackingStep === 2) {
            // On scene - show "Resolve Emergency"
            if (enRouteBtn) enRouteBtn.style.display = 'none';
            if (onSceneBtn) onSceneBtn.style.display = 'none';
            if (resolveBtn) resolveBtn.style.display = 'block';
        } else {
            // Resolved - hide all
            if (enRouteBtn) enRouteBtn.style.display = 'none';
            if (onSceneBtn) onSceneBtn.style.display = 'none';
            if (resolveBtn) resolveBtn.style.display = 'none';
        }
    },
    
    initTrackingButtons(emergencyId) {
        const acceptBtn = document.getElementById('acceptEmergencyBtn');
        const enRouteBtn = document.getElementById('markEnRouteBtn');
        const onSceneBtn = document.getElementById('markOnSceneBtn');
        const resolveBtn = document.getElementById('resolveEmergencyBtn');
        
        // Remove old listeners by cloning
        if (acceptBtn) {
            const newBtn = acceptBtn.cloneNode(true);
            acceptBtn.parentNode.replaceChild(newBtn, acceptBtn);
            newBtn.addEventListener('click', () => this.acceptEmergency(emergencyId));
        }
        
        if (enRouteBtn) {
            const newBtn = enRouteBtn.cloneNode(true);
            enRouteBtn.parentNode.replaceChild(newBtn, enRouteBtn);
            newBtn.addEventListener('click', () => this.markEnRoute());
        }
        
        if (onSceneBtn) {
            const newBtn = onSceneBtn.cloneNode(true);
            onSceneBtn.parentNode.replaceChild(newBtn, onSceneBtn);
            newBtn.addEventListener('click', () => this.markOnScene());
        }
        
        if (resolveBtn) {
            const newBtn = resolveBtn.cloneNode(true);
            resolveBtn.parentNode.replaceChild(newBtn, resolveBtn);
            newBtn.addEventListener('click', () => this.showResolveOverlay(emergencyId));
        }
    },
    
    markEnRoute() {
        this.currentTrackingStep = 1;
        this.updateTimeline();
        this.updateActionButtons(false);
        console.log('Marked as En Route');
    },
    
    markOnScene() {
        this.currentTrackingStep = 2;
        this.updateTimeline();
        this.updateActionButtons(false);
        console.log('Marked as On Scene');
    },
    
    showResolveOverlay(emergencyId) {
        const overlay = document.getElementById('resolveEmergencyOverlay');
        if (overlay) {
            overlay.style.display = 'flex';
            
            // Initialize overlay buttons
            const confirmBtn = document.getElementById('confirmResolveBtn');
            const cancelBtn = document.getElementById('cancelResolveBtn');
            
            if (confirmBtn) {
                const newBtn = confirmBtn.cloneNode(true);
                confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);
                newBtn.addEventListener('click', () => {
                    const resolutionType = document.querySelector('input[name="resolutionType"]:checked')?.value || 'resolved';
                    this.resolveEmergency(emergencyId, resolutionType);
                });
            }
            
            if (cancelBtn) {
                const newBtn = cancelBtn.cloneNode(true);
                cancelBtn.parentNode.replaceChild(newBtn, cancelBtn);
                newBtn.addEventListener('click', () => {
                    this.closeResolveOverlay();
                });
            }
        }
    },
    
    closeResolveOverlay() {
        const overlay = document.getElementById('resolveEmergencyOverlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    },
    
    resolveEmergency(emergencyId) {
        // Update emergency history using EmergencySystem method
        // First, find the specific emergency to ensure we're updating the right one
        const emergency = AppState.emergencyHistory.find(e => e.id === emergencyId);
        if (!emergency) {
            console.error('Emergency not found:', emergencyId);
            return;
        }
        
        // Update the specific emergency entry
        if (typeof EmergencySystem !== 'undefined') {
            // Temporarily set this as the only active emergency to use updateActiveHistoryEntry
            // Or update directly if the method supports it
            emergency.status = "COMPLETED";
            emergency.endedAt = new Date().toISOString();
            
            // Save to localStorage using the save function
            if (typeof saveEmergencyHistory !== 'undefined') {
                saveEmergencyHistory();
            } else {
                localStorage.setItem('velora_emergency_history', JSON.stringify(AppState.emergencyHistory));
            }
            
            console.log('Emergency history updated:', emergency);
        }
        
        // Reset responder state
        AppState.responderState.activeEmergencyId = null;
        AppState.responderState.isAvailable = true;
        
        // Update timeline
        this.currentTrackingStep = 3;
        this.updateTimeline();
        this.updateActionButtons(false);
        
        // Update availability status
        this.updateAvailabilityStatus();
        
        // Update availability toggle
        const availabilityToggle = document.getElementById('responderAvailabilityToggle');
        if (availabilityToggle) {
            availabilityToggle.checked = true;
        }
        
        // Navigate back to dashboard
        setTimeout(() => {
            this.showScreen('responder-home');
            this.loadResponderDashboard();
        }, 1500);
        
        console.log('Emergency resolved:', emergencyId);
    },
    
    updateAvailabilityStatus() {
        const statusElement = document.getElementById('responderAvailabilityStatus');
        if (!statusElement) return;
        
        if (AppState.responderState.isAvailable) {
            statusElement.textContent = 'AVAILABLE';
            statusElement.className = 'status-pill status-available';
        } else {
            statusElement.textContent = 'ON MISSION';
            statusElement.className = 'status-pill status-on-mission';
        }
    },
    
    showScreen(screenName) {
        // Hide all responder screens
        const homeScreen = document.getElementById('responderHomeScreen');
        const trackingScreen = document.getElementById('responderTrackingScreen');
        const analyticsScreen = document.getElementById('responderAnalyticsScreen');
        const settingsScreen = document.getElementById('responderSettingsScreen');
        
        if (homeScreen) homeScreen.style.display = 'none';
        if (trackingScreen) trackingScreen.style.display = 'none';
        if (analyticsScreen) analyticsScreen.style.display = 'none';
        if (settingsScreen) settingsScreen.style.display = 'none';
        
        // Show selected screen
        if (screenName === 'responder-home') {
            if (homeScreen) {
                homeScreen.style.display = 'block';
                // Refresh dashboard when showing home
                this.loadResponderDashboard();
            }
        } else if (screenName === 'responder-tracking') {
            if (trackingScreen) {
                trackingScreen.style.display = 'block';
            }
        } else if (screenName === 'responder-analytics') {
            if (analyticsScreen) {
                analyticsScreen.style.display = 'block';
                // Initialize analytics when showing
                if (typeof AnalyticsDashboard !== 'undefined') {
                    AnalyticsDashboard.load();
                }
            }
        } else if (screenName === 'responder-settings') {
            if (settingsScreen) {
                settingsScreen.style.display = 'block';
            }
        }
        
        // Update navigation
        this.updateNavigation(screenName);
    },
    
    initNavigation() {
        const navItems = document.querySelectorAll('#responderDashboard .nav-item');
        navItems.forEach(item => {
            item.addEventListener('click', () => {
                const screen = item.dataset.screen;
                if (screen) {
                    this.showScreen(screen);
                }
            });
        });
    },
    
    updateNavigation(activeScreen) {
        const navItems = document.querySelectorAll('#responderDashboard .nav-item');
        navItems.forEach(item => {
            item.classList.remove('active');
            if (item.dataset.screen === activeScreen) {
                item.classList.add('active');
            }
        });
    },
    
    initSettings() {
        const availabilityToggle = document.getElementById('responderAvailabilityToggle');
        const logoutBtn = document.getElementById('responderLogoutBtn');
        
        if (availabilityToggle) {
            availabilityToggle.addEventListener('change', (e) => {
                AppState.responderState.isAvailable = e.target.checked;
                this.updateAvailabilityStatus();
            });
        }
        
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                this.openLogoutOverlay();
            });
        }
        
        // Logout overlay buttons
        const confirmLogoutBtn = document.getElementById('confirmResponderLogoutBtn');
        const cancelLogoutBtn = document.getElementById('cancelResponderLogoutBtn');
        
        if (confirmLogoutBtn) {
            confirmLogoutBtn.addEventListener('click', () => {
                this.confirmLogout();
            });
        }
        
        if (cancelLogoutBtn) {
            cancelLogoutBtn.addEventListener('click', () => {
                this.closeLogoutOverlay();
            });
        }
    },
    
    openLogoutOverlay() {
        const overlay = document.getElementById('responderLogoutOverlay');
        if (overlay) {
            overlay.style.display = 'flex';
        }
    },
    
    closeLogoutOverlay() {
        const overlay = document.getElementById('responderLogoutOverlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    },
    
    confirmLogout() {
        // Stop all updates
        this.stopHealthUpdates();
        this.stopTimeElapsedUpdates();
        
        // Clear user state
        AppState.isAuthenticated = false;
        AppState.username = null;
        AppState.role = null;
        AppState.status = "IDLE";
        
        // Reset responder state
        AppState.responderState.isAvailable = true;
        AppState.responderState.activeEmergencyId = null;
        
        // Close overlay
        this.closeLogoutOverlay();
        
        // Navigate back to login
        if (typeof Router !== 'undefined') {
            Router.showScreen('login');
        }
        
        console.log('Responder logged out');
    },
    
    // Health vitals functions
    initHealthVitals() {
        this.initHealthGraphs();
        this.startHealthUpdates();
    },
    
    initHealthGraphs() {
        const graphs = {
            heartRate: document.getElementById('responderHeartRateGraph'),
            spO2: document.getElementById('responderSpO2Graph'),
            temperature: document.getElementById('responderTemperatureGraph')
        };
        
        Object.values(graphs).forEach(canvas => {
            if (canvas) {
                canvas.width = 80;
                canvas.height = 40;
                canvas.style.width = '80px';
                canvas.style.height = '40px';
            }
        });
        
        if (!this.healthGraphData) {
            this.healthGraphData = { heartRate: [], spO2: [], temperature: [] };
            const initialHR = 75, initialSpO2 = 98, initialTemp = 36.8;
            for (let i = 0; i < 50; i++) {
                this.healthGraphData.heartRate.push(initialHR + (Math.random() * 2 - 1));
                this.healthGraphData.spO2.push(initialSpO2 + (Math.random() * 0.5 - 0.25));
                this.healthGraphData.temperature.push(initialTemp + (Math.random() * 0.1 - 0.05));
            }
        }
    },
    
    startHealthUpdates() {
        this.stopHealthUpdates();
        this.healthUpdateInterval = setInterval(() => {
            let heartRate, spO2, temperature;
            if (typeof HealthSummary !== 'undefined' && HealthSummary.healthData) {
                heartRate = HealthSummary.healthData.heartRate;
                spO2 = HealthSummary.healthData.spO2;
                temperature = HealthSummary.healthData.temperature;
            } else {
                heartRate = Math.floor(Math.random() * 16) + 70;
                spO2 = Math.floor(Math.random() * 4) + 96;
                temperature = (Math.random() * 0.7 + 36.5).toFixed(1);
            }
            this.updateHealthDisplay(heartRate, spO2, temperature);
            this.updateHealthGraphData(heartRate, spO2, temperature);
            this.drawHealthGraphs();
        }, 3000 + Math.random() * 2000);
    },
    
    stopHealthUpdates() {
        if (this.healthUpdateInterval) {
            clearInterval(this.healthUpdateInterval);
            this.healthUpdateInterval = null;
        }
    },
    
    updateHealthDisplay(heartRate, spO2, temperature) {
        const hrElement = document.getElementById('responderHeartRate');
        const spO2Element = document.getElementById('responderSpO2');
        const tempElement = document.getElementById('responderTemperature');
        
        if (hrElement) {
            this.animateValue(hrElement, heartRate, true);
            const hrStat = document.getElementById('responderHeartRateStat');
            if (hrStat) {
                hrStat.classList.toggle('abnormal', heartRate < 60 || heartRate > 100);
            }
        }
        if (spO2Element) {
            this.animateValue(spO2Element, spO2, true);
            const spO2Stat = document.getElementById('responderSpO2Stat');
            if (spO2Stat) {
                spO2Stat.classList.toggle('abnormal', spO2 < 95);
            }
        }
        if (tempElement) {
            this.animateValue(tempElement, parseFloat(temperature), false);
            const tempStat = document.getElementById('responderTemperatureStat');
            if (tempStat) {
                tempStat.classList.toggle('abnormal', temperature < 36.0 || temperature > 37.5);
            }
        }
    },
    
    animateValue(element, targetValue, isInteger) {
        const currentValue = isInteger ? parseInt(element.textContent) : parseFloat(element.textContent);
        const diff = targetValue - currentValue;
        const steps = 10;
        let step = 0;
        const update = () => {
            step++;
            const progress = step / steps;
            const value = currentValue + (diff * progress);
            element.textContent = isInteger ? Math.round(value) : value.toFixed(1);
            if (step < steps) requestAnimationFrame(update);
        };
        update();
    },
    
    updateHealthGraphData(heartRate, spO2, temperature) {
        this.healthGraphData.heartRate.push(heartRate);
        this.healthGraphData.spO2.push(spO2);
        this.healthGraphData.temperature.push(temperature);
        if (this.healthGraphData.heartRate.length > 50) {
            this.healthGraphData.heartRate.shift();
            this.healthGraphData.spO2.shift();
            this.healthGraphData.temperature.shift();
        }
    },
    
    drawHealthGraphs() {
        this.drawHealthGraph('responderHeartRateGraph', this.healthGraphData.heartRate, '#ff1744');
        this.drawHealthGraph('responderSpO2Graph', this.healthGraphData.spO2, '#00e5ff');
        this.drawHealthGraph('responderTemperatureGraph', this.healthGraphData.temperature, '#ff9800');
    },
    
    drawHealthGraph(canvasId, data, color) {
        const canvas = document.getElementById(canvasId);
        if (!canvas || !data || data.length === 0) return;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const padding = 5;
        const width = canvas.width - padding * 2;
        const height = canvas.height - padding * 2;
        const min = Math.min(...data);
        const max = Math.max(...data);
        const range = max - min || 1;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        data.forEach((value, index) => {
            const x = padding + (index / (data.length - 1)) * width;
            const y = padding + height - ((value - min) / range) * height;
            if (index === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();
    },
    
    updateTimeElapsed(startedAt) {
        const timeElement = document.getElementById('trackingTimeElapsed');
        if (!timeElement) return;
        
        if (!startedAt) {
            timeElement.textContent = 'Just now';
            return;
        }
        
        const elapsed = this.formatTimeElapsed(startedAt);
        timeElement.textContent = elapsed;
    },
    
    startTimeElapsedUpdates(startedAt) {
        // Clear existing interval
        if (this.timeElapsedInterval) {
            clearInterval(this.timeElapsedInterval);
        }
        
        // Update immediately
        this.updateTimeElapsed(startedAt);
        
        // Update every second
        this.timeElapsedInterval = setInterval(() => {
            this.updateTimeElapsed(startedAt);
        }, 1000);
    },
    
    stopTimeElapsedUpdates() {
        if (this.timeElapsedInterval) {
            clearInterval(this.timeElapsedInterval);
            this.timeElapsedInterval = null;
        }
    },
    
    initNotes() {
        const addNoteBtn = document.getElementById('addNoteBtn');
        if (addNoteBtn) {
            const newBtn = addNoteBtn.cloneNode(true);
            addNoteBtn.parentNode.replaceChild(newBtn, addNoteBtn);
            newBtn.addEventListener('click', () => this.addNote());
        }
        this.loadNotes();
    },
    
    addNote() {
        const input = document.getElementById('responderNotesInput');
        if (!input || !input.value.trim()) return;
        const note = { text: input.value.trim(), timestamp: new Date().toISOString() };
        this.notes.push(note);
        input.value = '';
        this.displayNotes();
    },
    
    displayNotes() {
        const notesList = document.getElementById('responderNotesList');
        if (!notesList) return;
        notesList.innerHTML = '';
        this.notes.forEach(note => {
            const noteElement = document.createElement('div');
            noteElement.className = 'responder-note-item';
            const time = new Date(note.timestamp);
            const timeStr = time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            noteElement.innerHTML = `<div class="note-text">${note.text}</div><div class="note-time">${timeStr}</div>`;
            notesList.appendChild(noteElement);
        });
    },
    
    loadNotes() {
        this.notes = [];
        this.displayNotes();
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ResponderSystem;
}

