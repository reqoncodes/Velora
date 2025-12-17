// ============================================
// EMERGENCY RESPONSE SYSTEM
// ============================================
const EmergencySystem = {
    progressInterval: null,
    
    emergencyStatusUnsubscribe: null, // Real-time listener for victim emergency status
    
    init() {
        this.initSOSButton();
        this.initEmergencyOverlay();
        this.initIncidentSelection();
        this.initContacts();
        this.initNavigation();
        this.initSettings();
        this.initStatusScreen();
        this.updateStatusDisplay();
        
        // Initialize health summary for dashboard
        if (typeof HealthSummary !== 'undefined') {
            HealthSummary.isDashboard = true;
            HealthSummary.initDashboard();
        }
        
        // Set up real-time listener for victim emergency status (to see responder acceptance)
        this.setupVictimEmergencyStatusListener();
    },
    
    setupVictimEmergencyStatusListener() {
        // Clean up existing listener
        if (this.emergencyStatusUnsubscribe) {
            this.emergencyStatusUnsubscribe();
            this.emergencyStatusUnsubscribe = null;
        }
        
        // Only set up if user is authenticated and is a victim
        if (AppState.role !== 'victim' || !AppState.username) {
            return;
        }
        
        // Set up real-time listener for active emergency
        if (typeof FirebaseEmergency !== 'undefined' && AppState.username) {
            this.emergencyStatusUnsubscribe = FirebaseEmergency.subscribeToActiveEmergencyForVictim(
                AppState.username,
                (emergency) => {
                    if (emergency) {
                        console.log('🔥 Victim emergency status updated:', emergency);
                        
                        // Update AppState with latest emergency status
                        if (emergency.status === 'ACCEPTED') {
                            // Update status display to show responder accepted
                            this.updateVictimStatusDisplay(emergency);
                        }
                        
                        // Store Firebase ID if we have an active emergency
                        if (emergency.status === 'ACTIVE' || emergency.status === 'ACCEPTED') {
                            AppState.emergency.firebaseId = emergency.id;
                            AppState.emergency.status = emergency.status === 'ACCEPTED' ? 'ACCEPTED' : 'EMERGENCY';
                        }
                    } else {
                        // No active emergency
                        if (AppState.emergency.status === 'EMERGENCY' || AppState.emergency.status === 'ACCEPTED') {
                            // Emergency was resolved or cancelled
                            console.log('Emergency no longer active');
                        }
                    }
                }
            );
        }
    },
    
    updateVictimStatusDisplay(emergency) {
        // Update status screen if visible
        if (AppState.currentScreen === 'status') {
            this.updateStatusScreen();
        }
        
        // Update profile header status
        const statusElement = document.getElementById('victimStatus');
        if (statusElement) {
            if (emergency.status === 'ACCEPTED') {
                statusElement.textContent = 'RESPONDER ACCEPTED';
                statusElement.className = 'status-pill status-responder-accepted';
            } else if (emergency.status === 'ACTIVE') {
                statusElement.textContent = 'EMERGENCY';
                statusElement.className = 'status-pill status-emergency';
            }
        }
    },
    
    // ============================================
    // SOS BUTTON & EMERGENCY CONFIRMATION
    // ============================================
    initSOSButton() {
        const sosButton = document.getElementById('sosButton');
        if (sosButton) {
            // Remove any existing listeners by cloning the button
            const newButton = sosButton.cloneNode(true);
            sosButton.parentNode.replaceChild(newButton, sosButton);
            
            // Add fresh event listener
            newButton.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('SOS button clicked');
                this.showEmergencyConfirmation();
            });
            
            console.log('SOS button initialized');
        } else {
            console.error('SOS button not found in DOM');
        }
    },
    
    showEmergencyConfirmation() {
        const overlay = document.getElementById('emergencyConfirmationOverlay');
        if (overlay) {
            overlay.style.display = 'flex';
        }
    },
    
    hideEmergencyConfirmation() {
        const overlay = document.getElementById('emergencyConfirmationOverlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    },
    
    initEmergencyOverlay() {
        const confirmBtn = document.getElementById('confirmEmergencyBtn');
        const cancelConfirmBtn = document.getElementById('cancelConfirmBtn');
        
        if (confirmBtn) {
            confirmBtn.addEventListener('click', () => {
                this.confirmEmergency();
            });
        }
        
        if (cancelConfirmBtn) {
            cancelConfirmBtn.addEventListener('click', () => {
                this.hideEmergencyConfirmation();
            });
        }
    },
    
    async confirmEmergency() {
        // Update state
        AppState.status = "EMERGENCY";
        AppState.emergencyStatus = "EMERGENCY";
        AppState.emergency.status = "EMERGENCY";
        AppState.emergency.timestamp = new Date();
        AppState.emergency.progressStep = 0;
        AppState.emergency.incidentType = null;
        
        // Create emergency in Firebase (fire-and-forget)
        let firebaseEmergencyId = null;
        if (typeof FirebaseEmergency !== 'undefined' && AppState.username) {
            FirebaseEmergency.createEmergency(AppState.username, null).then(id => {
                if (id) {
                    AppState.emergency.firebaseId = id;
                    console.log('🚨 Emergency created in Firebase:', id);
                }
            }).catch(err => {
                console.error('Error creating emergency in Firebase:', err);
            });
        }
        
        // Create history entry (localStorage fallback)
        const historyEntry = await this.addHistoryEntry({
            incidentType: null,
            location: AppState.emergency.location,
            startedAt: AppState.emergency.timestamp,
            status: "ACTIVE",
            firebaseId: firebaseEmergencyId
        });
        
        // Store Firebase ID in AppState for later updates
        if (firebaseEmergencyId) {
            AppState.emergency.firebaseId = firebaseEmergencyId;
        }
        
        // Hide confirmation overlay
        this.hideEmergencyConfirmation();
        
        // Remove emergency history from all screens (except history screen)
        // Call this BEFORE showing any new screens
        this.hideHistoryElements();
        
        // Show incident selection
        this.showIncidentSelection();
        
        // Start progress simulation
        this.startProgressSimulation();
        
        // Update UI
        this.updateStatusDisplay();
        this.updateStatusScreen();
        this.updateEmergencyBanner();
        
        console.log('Emergency confirmed');
    },
    
    // ============================================
    // INCIDENT TYPE SELECTION
    // ============================================
    showIncidentSelection() {
        this.showScreen('incident-selection');
    },
    
    initIncidentSelection() {
        const incidentButtons = document.querySelectorAll('.incident-btn');
        
        incidentButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const incidentType = btn.dataset.incident;
                this.selectIncident(incidentType);
            });
        });
    },
    
    async selectIncident(incidentType) {
        AppState.selectedIncident = incidentType;
        AppState.emergency.incidentType = incidentType;
        
        // Update the latest emergency record (localStorage)
        if (AppState.emergencyHistory.length > 0) {
            const latest = AppState.emergencyHistory[AppState.emergencyHistory.length - 1];
            latest.incidentType = incidentType;
            saveEmergencyHistory();
        }
        
        // Update emergency in Firestore with incident type and reason
        if (AppState.emergency.firebaseId && typeof FirebaseEmergency !== 'undefined') {
            // Get current vitals
            let vitals = null;
            if (typeof HealthSummary !== 'undefined' && HealthSummary.healthData) {
                vitals = {
                    heartRate: HealthSummary.healthData.heartRate,
                    oxygen: HealthSummary.healthData.spO2,
                    temperature: HealthSummary.healthData.temperature
                };
            }
            
            const updates = {
                incidentType: incidentType,
                reason: this.getIncidentReason(incidentType),
                priority: FirebaseEmergency.calculatePriority ? FirebaseEmergency.calculatePriority(incidentType) : "MEDIUM"
            };
            
            // Update vitals if available
            if (vitals) {
                updates.vitals = vitals;
            }
            
            FirebaseEmergency.updateEmergency(AppState.emergency.firebaseId, updates).then(() => {
                console.log('✅ Emergency updated in Firestore with incident type:', incidentType);
            }).catch(err => {
                console.error('❌ Error updating emergency in Firestore:', err);
            });
        }
        
        // Navigate to status screen
        this.showScreen('status');
        this.updateStatusDisplay();
        
        console.log('Incident selected:', incidentType);
    },
    
    // ============================================
    // CONTACTS MANAGEMENT
    // ============================================
    initContacts() {
        this.loadContactsDisplay();
        this.initAddContact();
        this.updateEmergencyBanner();
    },
    
    loadContactsDisplay() {
        const contactsList = document.getElementById('contactsList');
        if (!contactsList) return;
        
        // Clear the list completely
        contactsList.innerHTML = '';
        
        // Remove duplicates from AppState.contacts before displaying
        // Use a Map to track unique contacts by name+phone combination
        const uniqueContactsMap = new Map();
        
        AppState.contacts.forEach(contact => {
            if (contact && contact.name && contact.phone) {
                const key = `${contact.name.toLowerCase().trim()}-${contact.phone.trim()}`;
                // Keep the first occurrence or the one with a valid ID
                if (!uniqueContactsMap.has(key) || !uniqueContactsMap.get(key).id) {
                    uniqueContactsMap.set(key, contact);
                }
            }
        });
        
        // Update AppState with deduplicated contacts
        AppState.contacts = Array.from(uniqueContactsMap.values());
        
        // Save deduplicated contacts back to storage
        if (AppState.contacts.length > 0) {
            saveContacts();
        }
        
        if (AppState.contacts.length === 0) {
            contactsList.innerHTML = `
                <div class="empty-state-container">
                    <p class="empty-state">No emergency contacts added yet.</p>
                </div>
            `;
            return;
        }
        
        AppState.contacts.forEach((contact) => {
            const contactItem = document.createElement('div');
            contactItem.className = 'contact-item';
            contactItem.innerHTML = `
                <div class="contact-info">
                    <span class="contact-name">${this.escapeHtml(contact.name)}</span>
                    <span class="contact-phone">${this.escapeHtml(contact.phone)}</span>
                </div>
                <div class="contact-actions">
                    <button class="contact-action-btn contact-call-btn" data-id="${contact.id}" title="Call">
                        <span class="action-icon">☎️</span>
                    </button>
                    <button class="contact-action-btn contact-edit-btn" data-id="${contact.id}" title="Edit">
                        <span class="action-icon">✏️</span>
                    </button>
                    <button class="contact-action-btn contact-delete-btn" data-id="${contact.id}" title="Delete">
                        <span class="action-icon">×</span>
                    </button>
                </div>
            `;
            contactsList.appendChild(contactItem);
            
            // Add event listeners
            const callBtn = contactItem.querySelector('.contact-call-btn');
            const editBtn = contactItem.querySelector('.contact-edit-btn');
            const deleteBtn = contactItem.querySelector('.contact-delete-btn');
            
            if (callBtn) {
                callBtn.addEventListener('click', () => {
                    this.callContact(contact.id);
                });
            }
            
            if (editBtn) {
                editBtn.addEventListener('click', () => {
                    this.editContact(contact.id);
                });
            }
            
            if (deleteBtn) {
                deleteBtn.addEventListener('click', () => {
                    this.deleteContact(contact.id);
                });
            }
        });
    },
    
    callContact(contactId) {
        const contact = AppState.contacts.find(c => c.id === contactId);
        if (contact) {
            console.log(`Calling ${contact.name}...`);
            // Placeholder for future phone integration
        }
    },
    
    editContact(contactId) {
        const contact = AppState.contacts.find(c => c.id === contactId);
        if (!contact) return;
        
        // Set edit mode
        this.editingContactId = contactId;
        
        // Update overlay title
        const overlayTitle = document.getElementById('contactOverlayTitle');
        if (overlayTitle) {
            overlayTitle.textContent = 'Edit Emergency Contact';
        }
        
        // Show delete button
        const deleteBtn = document.getElementById('deleteContactBtn');
        if (deleteBtn) {
            deleteBtn.style.display = 'block';
        }
        
        // Populate form
        const nameInput = document.getElementById('contactNameInput');
        const phoneInput = document.getElementById('contactPhoneInput');
        if (nameInput) nameInput.value = contact.name;
        if (phoneInput) phoneInput.value = contact.phone;
        
        // Clear errors
        this.hideContactErrors();
        
        // Show overlay
        const overlay = document.getElementById('addContactOverlay');
        if (overlay) {
            overlay.style.display = 'flex';
        }
    },
    
    deleteContact(contactId) {
        if (confirm('Are you sure you want to delete this contact?')) {
            AppState.contacts = AppState.contacts.filter(c => c.id !== contactId);
            saveContacts();
            this.loadContactsDisplay();
            console.log('Contact deleted');
        }
    },
    
    updateEmergencyBanner() {
        const banner = document.getElementById('contactsEmergencyBanner');
        if (banner) {
            if (AppState.emergency.status === "EMERGENCY") {
                banner.style.display = 'flex';
            } else {
                banner.style.display = 'none';
            }
        }
    },
    
    editingContactId: null,
    
    initAddContact() {
        const addContactBtn = document.getElementById('addContactBtn');
        const addContactOverlay = document.getElementById('addContactOverlay');
        const saveContactBtn = document.getElementById('saveContactBtn');
        const cancelContactBtn = document.getElementById('cancelContactBtn');
        const deleteContactBtn = document.getElementById('deleteContactBtn');
        const closeOverlayBtn = document.getElementById('closeContactOverlayBtn');
        
        if (addContactBtn) {
            addContactBtn.addEventListener('click', () => {
                this.openAddContactOverlay();
            });
        }
        
        if (saveContactBtn) {
            saveContactBtn.addEventListener('click', () => {
                this.saveContact();
            });
        }
        
        if (cancelContactBtn) {
            cancelContactBtn.addEventListener('click', () => {
                this.closeContactOverlay();
            });
        }
        
        if (deleteContactBtn) {
            deleteContactBtn.addEventListener('click', () => {
                if (this.editingContactId) {
                    this.deleteContact(this.editingContactId);
                    this.closeContactOverlay();
                }
            });
        }
        
        if (closeOverlayBtn) {
            closeOverlayBtn.addEventListener('click', () => {
                this.closeContactOverlay();
            });
        }
        
        // Close overlay when clicking outside
        if (addContactOverlay) {
            addContactOverlay.addEventListener('click', (e) => {
                if (e.target === addContactOverlay) {
                    this.closeContactOverlay();
                }
            });
        }
    },
    
    openAddContactOverlay() {
        // Reset to add mode
        this.editingContactId = null;
        
        // Update overlay title
        const overlayTitle = document.getElementById('contactOverlayTitle');
        if (overlayTitle) {
            overlayTitle.textContent = 'Add Emergency Contact';
        }
        
        // Hide delete button
        const deleteBtn = document.getElementById('deleteContactBtn');
        if (deleteBtn) {
            deleteBtn.style.display = 'none';
        }
        
        // Clear form
        const nameInput = document.getElementById('contactNameInput');
        const phoneInput = document.getElementById('contactPhoneInput');
        if (nameInput) nameInput.value = '';
        if (phoneInput) phoneInput.value = '';
        
        // Clear errors
        this.hideContactErrors();
        
        // Show overlay
        const overlay = document.getElementById('addContactOverlay');
        if (overlay) {
            overlay.style.display = 'flex';
        }
    },
    
    closeContactOverlay() {
        const overlay = document.getElementById('addContactOverlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
        this.editingContactId = null;
    },
    
    showContactError(elementId, message) {
        const errorElement = document.getElementById(elementId);
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.classList.add('show');
        }
    },
    
    hideContactErrors() {
        const nameError = document.getElementById('contactNameError');
        const phoneError = document.getElementById('contactPhoneError');
        if (nameError) {
            nameError.textContent = '';
            nameError.classList.remove('show');
        }
        if (phoneError) {
            phoneError.textContent = '';
            phoneError.classList.remove('show');
        }
    },
    
    saveContact() {
        const nameInput = document.getElementById('contactNameInput');
        const phoneInput = document.getElementById('contactPhoneInput');
        
        if (!nameInput || !phoneInput) return;
        
        const name = nameInput.value.trim();
        const phone = phoneInput.value.trim();
        
        // Clear previous errors
        this.hideContactErrors();
        let isValid = true;
        
        // Validate name
        if (!name) {
            this.showContactError('contactNameError', 'Name is required');
            nameInput.classList.add('error');
            isValid = false;
        } else {
            nameInput.classList.remove('error');
        }
        
        // Validate phone
        if (!phone) {
            this.showContactError('contactPhoneError', 'Phone number is required');
            phoneInput.classList.add('error');
            isValid = false;
        } else if (!/^\d+$/.test(phone)) {
            this.showContactError('contactPhoneError', 'Phone must be numeric');
            phoneInput.classList.add('error');
            isValid = false;
        } else if (phone.length < 10) {
            this.showContactError('contactPhoneError', 'Phone number must be at least 10 digits');
            phoneInput.classList.add('error');
            isValid = false;
        } else {
            phoneInput.classList.remove('error');
        }
        
        if (!isValid) return;
        
        if (this.editingContactId) {
            // Update existing contact
            const contact = AppState.contacts.find(c => c.id === this.editingContactId);
            if (contact) {
                contact.name = name;
                contact.phone = phone;
                saveContacts();
                console.log('Contact updated:', { id: contact.id, name, phone });
            }
        } else {
            // Add new contact - use string ID for Firestore compatibility
            // Use a more unique ID to prevent duplicates
            const newContact = {
                id: String(Date.now()) + '-' + Math.random().toString(36).substr(2, 9),
                name: name,
                phone: phone
            };
            
            // Check if contact already exists (prevent duplicates)
            const existingContact = AppState.contacts.find(c => 
                c.name.toLowerCase() === name.toLowerCase() && c.phone === phone
            );
            
            if (existingContact) {
                console.warn('Contact already exists:', existingContact);
                this.closeContactOverlay();
                this.loadContactsDisplay();
                return;
            }
            
            AppState.contacts.push(newContact);
            saveContacts();
            console.log('Contact added:', newContact);
        }
        
        // Clear input fields
        const nameInputField = document.getElementById('contactNameInput');
        const phoneInputField = document.getElementById('contactPhoneInput');
        if (nameInputField) nameInputField.value = '';
        if (phoneInputField) phoneInputField.value = '';
        
        // Close overlay and reload display
        this.closeContactOverlay();
        this.loadContactsDisplay();
    },
    
    // ============================================
    // NAVIGATION
    // ============================================
    initNavigation() {
        const navItems = document.querySelectorAll('.nav-item');
        
        navItems.forEach(item => {
            item.addEventListener('click', () => {
                const screen = item.dataset.screen;
                if (screen && !item.classList.contains('disabled')) {
                    this.showScreen(screen);
                }
            });
        });
    },
    
    showScreen(screenName) {
        AppState.currentScreen = screenName;
        
        // FIRST: Hide history elements from all screens before showing any screen
        // This prevents history from appearing on wrong screens
        if (screenName !== 'history') {
            this.hideHistoryElements();
        }
        
        // Hide all screens
        const screens = ['home', 'contacts', 'status', 'settings', 'incident-selection', 'history'];
        screens.forEach(screen => {
            const element = document.getElementById(`${screen}Screen`);
            if (element) {
                element.style.display = 'none';
            }
        });
        
        // Show selected screen
        const selectedScreen = document.getElementById(`${screenName}Screen`);
        if (selectedScreen) {
            selectedScreen.style.display = 'block';
        }
        
        // Re-initialize SOS button when showing home screen
        if (screenName === 'home') {
            this.initSOSButton();
            console.log('Home screen shown - SOS button re-initialized');
        }
        
        // Update navigation active state
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.classList.remove('active');
            if (item.dataset.screen === screenName) {
                item.classList.add('active');
            }
        });
        
        // Load screen-specific content
        if (screenName === 'contacts') {
            this.loadContactsDisplay();
            this.updateEmergencyBanner();
            // Hide history elements again after loading
            this.hideHistoryElements();
        } else if (screenName === 'status') {
            this.updateStatusScreen();
            // Re-initialize status screen buttons (in case they were removed/re-added)
            this.initStatusScreenButtons();
            // Initialize map if emergency is active
            if (AppState.emergency.status === "EMERGENCY" && typeof Maps !== 'undefined') {
                Maps.initStatusMap();
            }
            // Hide history elements again after loading
            this.hideHistoryElements();
        } else if (screenName === 'history') {
            // Only load history display when actually on history screen
            this.loadHistoryDisplay();
            // Initialize history screen buttons
            this.initHistoryScreen();
        } else if (screenName === 'settings') {
            this.loadSettingsUI();
            // Re-initialize settings buttons (in case they were removed/re-added)
            this.initSettingsButtons();
            // Hide history elements again after loading
            this.hideHistoryElements();
        } else if (screenName === 'home') {
            // Re-initialize SOS button when showing home screen
            this.initSOSButton();
            // Update status display
            this.updateStatusDisplay();
            // Update emergency banner
            this.updateEmergencyBanner();
            // Hide history elements again after loading
            this.hideHistoryElements();
        }
        
        // Final check: Always ensure history is hidden on non-history screens
        if (screenName !== 'history') {
            this.hideHistoryElements();
        }
    },
    
    hideHistoryElements() {
        // Ensure history elements are hidden when not on history screen
        const emptyState = document.getElementById('historyEmptyState');
        const historyList = document.getElementById('historyList');
        const historyScreen = document.getElementById('historyScreen');
        
        // Only hide if not on history screen
        if (!historyScreen || historyScreen.style.display === 'none') {
            if (emptyState) {
                emptyState.style.display = 'none';
            }
            if (historyList) {
                historyList.style.display = 'none';
                // Clear any cards that might have been added
                historyList.innerHTML = '';
            }
        }
        
        // Get all screens that should not have history
        const homeScreen = document.getElementById('homeScreen');
        const contactsScreen = document.getElementById('contactsScreen');
        const statusScreen = document.getElementById('statusScreen');
        const settingsScreen = document.getElementById('settingsScreen');
        
        // Aggressively remove all history-related elements from non-history screens
        [homeScreen, contactsScreen, statusScreen, settingsScreen].forEach(screen => {
            if (screen) {
                // Find and remove all history-related elements
                const historySelectors = [
                    '.history-card',
                    '.history-list',
                    '.history-empty-state',
                    '.history-header',
                    '.history-actions',
                    '.history-detail',
                    '.history-label',
                    '.history-value',
                    '.history-status-badge',
                    '.history-incident-type',
                    '.history-card-header',
                    '.history-card-body',
                    '.history-card-title'
                ];
                
                historySelectors.forEach(selector => {
                    const elements = screen.querySelectorAll(selector);
                    elements.forEach(element => {
                        element.remove();
                    });
                });
                
                // Also check all elements for history-related classes
                const allElements = screen.querySelectorAll('*');
                allElements.forEach(element => {
                    const classList = Array.from(element.classList);
                    const hasHistoryClass = classList.some(className => className.startsWith('history-'));
                    if (hasHistoryClass) {
                        element.remove();
                    }
                });
            }
        });
        
        // Remove any history cards that might be anywhere outside history screen
        const allHistoryCards = document.querySelectorAll('.history-card');
        allHistoryCards.forEach(card => {
            // Only keep if in history screen
            if (historyScreen && !historyScreen.contains(card)) {
                card.remove();
            }
        });
        
        // Force hide with inline styles as final backup
        const allHistoryElements = document.querySelectorAll('.history-card, .history-list, .history-empty-state, .history-header, .history-actions');
        allHistoryElements.forEach(element => {
            if (historyScreen && !historyScreen.contains(element)) {
                element.style.display = 'none';
                element.style.visibility = 'hidden';
                element.style.opacity = '0';
                element.style.height = '0';
                element.style.width = '0';
                element.style.overflow = 'hidden';
                element.style.padding = '0';
                element.style.margin = '0';
                // Try to remove it
                if (element.parentNode) {
                    try {
                        element.parentNode.removeChild(element);
                    } catch (e) {
                        // Element might already be removed
                    }
                }
            }
        });
    },
    
    // ============================================
    // STATUS SCREEN
    // ============================================
    initStatusScreen() {
        // Initialize status screen buttons
        this.initStatusScreenButtons();
    },
    
    initStatusScreenButtons() {
        // Use event delegation on the status screen container
        const statusScreen = document.getElementById('statusScreen');
        if (statusScreen) {
            // Cancel Emergency button on status screen
            const cancelBtn = statusScreen.querySelector('#cancelEmergencyBtn');
            if (cancelBtn) {
                // Remove any existing listeners by replacing the button
                const newCancelBtn = cancelBtn.cloneNode(true);
                cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
                newCancelBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Cancel Emergency button clicked');
                    this.openCancelEmergencyOverlay();
                });
            }
            
            // Update Incident button
            const updateBtn = statusScreen.querySelector('#updateIncidentBtn');
            if (updateBtn) {
                const newUpdateBtn = updateBtn.cloneNode(true);
                updateBtn.parentNode.replaceChild(newUpdateBtn, updateBtn);
                newUpdateBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    this.showIncidentSelection();
                });
            }
        }
        
        // Confirm Cancel button in overlay (outside status screen)
        const confirmCancelBtn = document.getElementById('confirmCancelBtn');
        if (confirmCancelBtn) {
            const newConfirmBtn = confirmCancelBtn.cloneNode(true);
            confirmCancelBtn.parentNode.replaceChild(newConfirmBtn, confirmCancelBtn);
            newConfirmBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Confirm Cancel button clicked');
                this.cancelEmergency();
            });
        }
        
        // Keep Emergency button in overlay
        const keepEmergencyBtn = document.getElementById('keepEmergencyBtn');
        if (keepEmergencyBtn) {
            const newKeepBtn = keepEmergencyBtn.cloneNode(true);
            keepEmergencyBtn.parentNode.replaceChild(newKeepBtn, keepEmergencyBtn);
            newKeepBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Keep Emergency button clicked');
                this.closeCancelEmergencyOverlay();
            });
        }
    },
    
    openCancelEmergencyOverlay() {
        const overlay = document.getElementById('cancelEmergencyOverlay');
        if (overlay) {
            overlay.style.display = 'flex';
            
            // Prevent closing by clicking outside - user must choose
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    e.stopPropagation();
                    // Do nothing - force user to choose a button
                }
            });
            
            console.log('Cancel Emergency overlay opened');
        } else {
            console.error('Cancel Emergency overlay not found');
        }
    },
    
    closeCancelEmergencyOverlay() {
        const overlay = document.getElementById('cancelEmergencyOverlay');
        if (overlay) {
            overlay.style.display = 'none';
            console.log('Cancel Emergency overlay closed');
        }
    },
    
    showCancelEmergencyOverlay() {
        // Alias for backward compatibility
        this.openCancelEmergencyOverlay();
    },
    
    hideCancelEmergencyOverlay() {
        // Alias for backward compatibility
        this.closeCancelEmergencyOverlay();
    },
    
    clearEmergencyIntervals() {
        // Stop progress simulation
        this.stopProgressSimulation();
        
        // Stop radar animation
        if (typeof Maps !== 'undefined') {
            Maps.destroy();
            Maps.statusMapInitialized = false;
        }
    },
    
    async cancelEmergency() {
        console.log('cancelEmergency() called');
        
        // Cancel emergency in Firebase (fire-and-forget)
        if (AppState.emergency.firebaseId && typeof FirebaseEmergency !== 'undefined') {
            FirebaseEmergency.cancelEmergency(AppState.emergency.firebaseId).then(() => {
                console.log('Emergency cancelled in Firebase:', AppState.emergency.firebaseId);
            }).catch(err => {
                console.error('Error cancelling emergency in Firebase:', err);
            });
        }
        
        // Update active history entry (localStorage)
        await this.updateActiveHistoryEntry({
            endedAt: new Date().toISOString(),
            status: "CANCELLED"
        });
        
        // Reset emergency state
        AppState.status = "IDLE";
        AppState.emergencyStatus = "IDLE";
        AppState.emergency.status = "IDLE";
        AppState.emergency.incidentType = null;
        AppState.emergency.timestamp = null;
        AppState.emergency.progressStep = 0;
        AppState.emergency.firebaseId = null;
        AppState.selectedIncident = null;
        
        // Clear all intervals
        this.clearEmergencyIntervals();
        
        // Hide cancel overlay
        this.closeCancelEmergencyOverlay();
        
        // Remove emergency history from all screens (except history screen)
        this.hideHistoryElements();
        
        // Navigate back to home screen (victim home)
        this.showScreen('home');
        
        // Update all displays
        this.updateStatusDisplay();
        this.updateStatusScreen();
        this.updateNavigationState();
        this.updateEmergencyBanner();
        
        console.log('Emergency cancelled - State reset to IDLE, navigated to home');
    },
    
    startProgressSimulation() {
        // Clear any existing interval
        this.stopProgressSimulation();
        
        // Progress steps automatically every 4-6 seconds
        const progressStep = () => {
            if (AppState.emergency.status === "EMERGENCY" && AppState.emergency.progressStep < 3) {
                AppState.emergency.progressStep++;
                this.updateStatusScreen();
                
                // Schedule next step
                const delay = Math.random() * 2000 + 4000; // 4000-6000ms
                this.progressInterval = setTimeout(progressStep, delay);
            }
        };
        
        // Start first step after initial delay
        const initialDelay = Math.random() * 2000 + 4000;
        this.progressInterval = setTimeout(progressStep, initialDelay);
    },
    
    stopProgressSimulation() {
        if (this.progressInterval) {
            clearTimeout(this.progressInterval);
            this.progressInterval = null;
        }
    },
    
    updateStatusScreen() {
        const emptyState = document.getElementById('statusEmptyState');
        const activeContent = document.getElementById('statusActiveContent');
        const statusPill = document.getElementById('statusPillLarge');
        const timestamp = document.getElementById('statusTimestamp');
        const incidentType = document.getElementById('statusIncidentType');
        
        if (AppState.emergency.status === "EMERGENCY") {
            // Show active content
            if (emptyState) emptyState.style.display = 'none';
            if (activeContent) activeContent.style.display = 'block';
            
            // Update status pill
            if (statusPill) {
                statusPill.textContent = 'EMERGENCY';
                statusPill.className = 'status-pill-large emergency-active';
            }
            
            // Update timestamp
            if (timestamp && AppState.emergency.timestamp) {
                const time = AppState.emergency.timestamp.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit'
                });
                timestamp.textContent = `Triggered at: ${time}`;
            }
            
            // Update incident type
            if (incidentType) {
                incidentType.textContent = AppState.emergency.incidentType || 'Incident type not specified.';
            }
            
            // Update timeline
            this.updateTimeline();
        } else {
            // Show empty state
            if (emptyState) emptyState.style.display = 'block';
            if (activeContent) activeContent.style.display = 'none';
            
            // Update status pill
            if (statusPill) {
                statusPill.textContent = 'IDLE';
                statusPill.className = 'status-pill-large';
            }
            
            if (timestamp) {
                timestamp.textContent = '';
            }
        }
    },
    
    updateTimeline() {
        const steps = document.querySelectorAll('.timeline-step');
        const currentStep = AppState.emergency.progressStep;
        
        steps.forEach((step, index) => {
            step.classList.remove('completed', 'active', 'pending');
            
            if (index < currentStep) {
                step.classList.add('completed');
            } else if (index === currentStep) {
                step.classList.add('active');
            } else {
                step.classList.add('pending');
            }
        });
    },
    
    // ============================================
    // STATUS DISPLAY (GENERAL)
    // ============================================
    updateStatusDisplay() {
        // Update status pill on home screen
        const statusElement = document.getElementById('victimStatus');
        if (statusElement) {
            statusElement.textContent = AppState.status;
            if (AppState.status === "EMERGENCY") {
                statusElement.style.background = 'rgba(255, 23, 68, 0.15)';
                statusElement.style.borderColor = 'rgba(255, 23, 68, 0.5)';
                statusElement.style.color = 'var(--neon-red)';
                statusElement.style.boxShadow = '0 0 15px rgba(255, 23, 68, 0.3)';
            } else {
                statusElement.style.background = 'rgba(0, 230, 118, 0.15)';
                statusElement.style.borderColor = 'rgba(0, 230, 118, 0.3)';
                statusElement.style.color = 'var(--emerald-green)';
                statusElement.style.boxShadow = '0 0 15px rgba(0, 230, 118, 0.2)';
            }
        }
        
        // Update bottom navigation active state
        this.updateNavigationState();
    },
    
    updateNavigationState() {
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            const screen = item.dataset.screen;
            if (screen === 'status' && AppState.emergency.status === "EMERGENCY") {
                item.classList.add('emergency-active');
            } else {
                item.classList.remove('emergency-active');
            }
        });
    },
    
    // ============================================
    // SETTINGS
    // ============================================
    initSettings() {
        this.initSettingsToggles();
        this.initSettingsButtons();
        this.loadSettingsUI();
    },
    
    initSettingsToggles() {
        // Notifications Toggle
        const notificationsToggle = document.getElementById('notificationsToggle');
        if (notificationsToggle) {
            notificationsToggle.addEventListener('change', (e) => {
                AppState.settings.notificationsEnabled = e.target.checked;
                saveSettings();
                console.log('Notifications:', e.target.checked ? 'ON' : 'OFF');
            });
        }
        
        // Vibration Toggle
        const vibrationToggle = document.getElementById('vibrationToggle');
        if (vibrationToggle) {
            vibrationToggle.addEventListener('change', (e) => {
                AppState.settings.vibrationEnabled = e.target.checked;
                saveSettings();
                this.updateVibrationSliderState();
                console.log('Vibration:', e.target.checked ? 'ON' : 'OFF');
            });
        }
        
        // Vibration Strength Slider
        const vibrationSlider = document.getElementById('vibrationStrengthSlider');
        const vibrationValue = document.getElementById('vibrationStrengthValue');
        if (vibrationSlider) {
            vibrationSlider.addEventListener('input', (e) => {
                const value = parseInt(e.target.value);
                AppState.settings.vibrationStrength = value;
                saveSettings();
                
                // Update display text
                if (vibrationValue) {
                    const labels = ['', 'Light', 'Light-Medium', 'Medium', 'Medium-Strong', 'Strong'];
                    vibrationValue.textContent = labels[value] || 'Medium';
                }
                
                console.log('Vibration Strength:', value);
            });
        }
        
        // Health Data Sharing Toggle
        const healthDataToggle = document.getElementById('healthDataSharingToggle');
        if (healthDataToggle) {
            healthDataToggle.addEventListener('change', (e) => {
                AppState.settings.healthDataSharing = e.target.checked;
                saveSettings();
                console.log('Health Data Sharing:', e.target.checked ? 'ON' : 'OFF');
            });
        }
        
        // Location Sharing Toggle
        const locationToggle = document.getElementById('locationSharingToggle');
        if (locationToggle) {
            locationToggle.addEventListener('change', (e) => {
                AppState.settings.locationSharing = e.target.checked;
                saveSettings();
                console.log('Location Sharing:', e.target.checked ? 'ON' : 'OFF');
            });
        }
    },
    
    initSettingsButtons() {
        // Manage Contacts Button
        const manageContactsBtn = document.getElementById('manageContactsBtn');
        if (manageContactsBtn) {
            manageContactsBtn.addEventListener('click', () => {
                this.showScreen('contacts');
            });
        }
        
        // Edit Health Info Button
        const editHealthInfoBtn = document.getElementById('editHealthInfoBtn');
        if (editHealthInfoBtn) {
            editHealthInfoBtn.addEventListener('click', () => {
                // Placeholder for future health details screen
                console.log('Edit Health Information - Coming soon');
                alert('Health Information editing will be available in a future update.');
            });
        }
        
        // Logout Button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            // Remove old listener by cloning
            const newLogoutBtn = logoutBtn.cloneNode(true);
            logoutBtn.parentNode.replaceChild(newLogoutBtn, logoutBtn);
            newLogoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Logout button clicked');
                this.openLogoutOverlay();
            });
        }
        
        // Logout Overlay Buttons
        const confirmLogoutBtn = document.getElementById('confirmLogoutBtn');
        const cancelLogoutBtn = document.getElementById('cancelLogoutBtn');
        
        if (confirmLogoutBtn) {
            // Remove old listener by cloning
            const newConfirmBtn = confirmLogoutBtn.cloneNode(true);
            confirmLogoutBtn.parentNode.replaceChild(newConfirmBtn, confirmLogoutBtn);
            newConfirmBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Confirm Logout button clicked');
                this.confirmLogout();
            });
        }
        
        if (cancelLogoutBtn) {
            // Remove old listener by cloning
            const newCancelBtn = cancelLogoutBtn.cloneNode(true);
            cancelLogoutBtn.parentNode.replaceChild(newCancelBtn, cancelLogoutBtn);
            newCancelBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Cancel Logout button clicked');
                this.closeLogoutOverlay();
            });
        }
    },
    
    loadSettingsUI() {
        // Load settings from state and update UI
        const settings = AppState.settings;
        
        const notificationsToggle = document.getElementById('notificationsToggle');
        if (notificationsToggle) {
            notificationsToggle.checked = settings.notificationsEnabled;
        }
        
        const vibrationToggle = document.getElementById('vibrationToggle');
        if (vibrationToggle) {
            vibrationToggle.checked = settings.vibrationEnabled;
        }
        
        const vibrationSlider = document.getElementById('vibrationStrengthSlider');
        const vibrationValue = document.getElementById('vibrationStrengthValue');
        if (vibrationSlider) {
            vibrationSlider.value = settings.vibrationStrength;
            this.updateVibrationSliderState();
            
            if (vibrationValue) {
                const labels = ['', 'Light', 'Light-Medium', 'Medium', 'Medium-Strong', 'Strong'];
                vibrationValue.textContent = labels[settings.vibrationStrength] || 'Medium';
            }
        }
        
        const healthDataToggle = document.getElementById('healthDataSharingToggle');
        if (healthDataToggle) {
            healthDataToggle.checked = settings.healthDataSharing;
        }
        
        const locationToggle = document.getElementById('locationSharingToggle');
        if (locationToggle) {
            locationToggle.checked = settings.locationSharing;
        }
    },
    
    updateVibrationSliderState() {
        const vibrationSlider = document.getElementById('vibrationStrengthSlider');
        const vibrationToggle = document.getElementById('vibrationToggle');
        
        if (vibrationSlider && vibrationToggle) {
            vibrationSlider.disabled = !vibrationToggle.checked;
            if (vibrationSlider.disabled) {
                vibrationSlider.style.opacity = '0.5';
            } else {
                vibrationSlider.style.opacity = '1';
            }
        }
    },
    
    openLogoutOverlay() {
        const overlay = document.getElementById('logoutOverlay');
        if (overlay) {
            overlay.style.display = 'flex';
            console.log('Logout overlay opened');
        } else {
            console.error('Logout overlay not found');
        }
    },
    
    closeLogoutOverlay() {
        const overlay = document.getElementById('logoutOverlay');
        if (overlay) {
            overlay.style.display = 'none';
            console.log('Logout overlay closed');
        }
    },
    
    showLogoutOverlay() {
        // Alias for backward compatibility
        this.openLogoutOverlay();
    },
    
    hideLogoutOverlay() {
        // Alias for backward compatibility
        this.closeLogoutOverlay();
    },
    
    confirmLogout() {
        console.log('confirmLogout() called');
        
        // Clear user state
        AppState.isAuthenticated = false;
        AppState.username = null;
        AppState.role = null;
        AppState.status = "IDLE";
        AppState.currentScreen = "home";
        AppState.emergencyStatus = "IDLE";
        AppState.selectedIncident = null;
        
        // Reset emergency state
        AppState.emergency.status = "IDLE";
        AppState.emergency.incidentType = null;
        AppState.emergency.timestamp = null;
        AppState.emergency.progressStep = 0;
        
        // Clear intervals & listeners
        this.clearEmergencyIntervals();
        
        // Stop health summary updates
        if (typeof HealthSummary !== 'undefined') {
            HealthSummary.destroy();
        }
        
        // Close overlay
        this.closeLogoutOverlay();
        
        // Navigate back to login
        Router.showScreen('login');
        
        console.log('User logged out - State reset, navigated to login');
    },
    
    logout() {
        // Alias for backward compatibility
        this.confirmLogout();
    },
    
    // ============================================
    // EMERGENCY HISTORY
    // ============================================
    async addHistoryEntry(data) {
        // Use FirebaseDB if available, otherwise create entry locally
        if (typeof FirebaseDB !== 'undefined' && FirebaseDB.useFirebase && AppState.username) {
            try {
                const entry = await FirebaseDB.addEmergencyHistory(AppState.username, data);
                // Update AppState with the entry (FirebaseDB already added it)
                const index = AppState.emergencyHistory.findIndex(e => e.id === entry.id);
                if (index === -1) {
                    AppState.emergencyHistory.push(entry);
                }
                console.log('History entry added to Firebase:', entry);
                return entry;
            } catch (error) {
                console.error('Error adding history entry to Firebase:', error);
            }
        }
        
        // Fallback to local storage
        const entry = {
            id: Date.now().toString(),
            incidentType: data.incidentType || null,
            location: data.location || "Upper Hinaplanon, Iligan City",
            startedAt: data.startedAt || new Date().toISOString(),
            endedAt: data.endedAt || null,
            status: data.status || "ACTIVE"
        };
        
        AppState.emergencyHistory.push(entry);
        saveEmergencyHistory();
        
        console.log('History entry added (local):', entry);
        return entry;
    },
    
    async updateActiveHistoryEntry(updates) {
        // Find the latest ACTIVE entry
        for (let i = AppState.emergencyHistory.length - 1; i >= 0; i--) {
            const entry = AppState.emergencyHistory[i];
            if (entry.status === "ACTIVE") {
                // Update the entry
                Object.assign(entry, updates);
                
                // Always save to localStorage as backup
                saveEmergencyHistory();
                
                // Update in Firebase (fire-and-forget)
                if (typeof FirebaseDB !== 'undefined') {
                    FirebaseDB.updateEmergencyHistory(entry.id, updates).catch(err => {
                        console.error('Error updating history in Firebase:', err);
                    });
                }
                
                console.log('History entry updated:', entry);
                return entry;
            }
        }
        console.warn('No active history entry found to update');
        return null;
    },
    
    initHistoryScreen() {
        // Initialize Clear History button
        const clearHistoryBtn = document.getElementById('clearHistoryBtn');
        if (clearHistoryBtn) {
            // Remove old listener by cloning
            const newBtn = clearHistoryBtn.cloneNode(true);
            clearHistoryBtn.parentNode.replaceChild(newBtn, clearHistoryBtn);
            newBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.showClearHistoryOverlay();
            });
        }
        
        // Clear History Overlay Buttons
        const confirmClearBtn = document.getElementById('confirmClearHistoryBtn');
        const cancelClearBtn = document.getElementById('cancelClearHistoryBtn');
        
        if (confirmClearBtn) {
            const newConfirmBtn = confirmClearBtn.cloneNode(true);
            confirmClearBtn.parentNode.replaceChild(newConfirmBtn, confirmClearBtn);
            newConfirmBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.clearAllHistory();
            });
        }
        
        if (cancelClearBtn) {
            const newCancelBtn = cancelClearBtn.cloneNode(true);
            cancelClearBtn.parentNode.replaceChild(newCancelBtn, cancelClearBtn);
            newCancelBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.hideClearHistoryOverlay();
            });
        }
    },
    
    showClearHistoryOverlay() {
        const overlay = document.getElementById('clearHistoryOverlay');
        if (overlay) {
            overlay.style.display = 'flex';
            console.log('Clear History overlay opened');
        }
    },
    
    hideClearHistoryOverlay() {
        const overlay = document.getElementById('clearHistoryOverlay');
        if (overlay) {
            overlay.style.display = 'none';
            console.log('Clear History overlay closed');
        }
    },
    
    clearAllHistory() {
        // Clear all history from state
        AppState.emergencyHistory = [];
        
        // Clear from localStorage
        localStorage.removeItem('velora_emergency_history');
        
        // Hide overlay
        this.hideClearHistoryOverlay();
        
        // Remove history elements from all screens first
        this.hideHistoryElements();
        
        // Reload history display (will show empty state) - only if on history screen
        const historyScreen = document.getElementById('historyScreen');
        if (historyScreen && historyScreen.style.display !== 'none') {
            this.loadHistoryDisplay();
        }
        
        console.log('All emergency history cleared');
    },
    
    loadHistoryDisplay() {
        // First, ensure history is hidden on all non-history screens
        this.hideHistoryElements();
        
        // Only load if history screen is visible
        const historyScreen = document.getElementById('historyScreen');
        if (!historyScreen || historyScreen.style.display === 'none') {
            // Hide history elements if not on history screen
            const emptyState = document.getElementById('historyEmptyState');
            const historyList = document.getElementById('historyList');
            if (emptyState) emptyState.style.display = 'none';
            if (historyList) {
                historyList.style.display = 'none';
                historyList.innerHTML = '';
            }
            return;
        }
        
        const emptyState = document.getElementById('historyEmptyState');
        const historyList = document.getElementById('historyList');
        
        if (!emptyState || !historyList) return;
        
        // Clear existing list first
        historyList.innerHTML = '';
        
        // Filter out ACTIVE entries (only show completed/cancelled)
        const completedHistory = AppState.emergencyHistory.filter(entry => 
            entry.status !== "ACTIVE"
        );
        
        if (completedHistory.length === 0) {
            emptyState.style.display = 'block';
            historyList.style.display = 'none';
            // Ensure list is empty
            historyList.innerHTML = '';
            return;
        }
        
        emptyState.style.display = 'none';
        historyList.style.display = 'block';
        
        // Sort by start time (newest first)
        const sortedHistory = completedHistory.sort((a, b) => {
            const dateA = new Date(a.startedAt);
            const dateB = new Date(b.startedAt);
            return dateB - dateA;
        });
        
        // Create history cards - ensure we're only appending to history screen
        // Double-check that historyList is actually inside historyScreen
        if (historyScreen && historyScreen.style.display !== 'none') {
            // Verify historyList is inside historyScreen
            let parent = historyList.parentElement;
            let isInHistoryScreen = false;
            while (parent) {
                if (parent.id === 'historyScreen') {
                    isInHistoryScreen = true;
                    break;
                }
                parent = parent.parentElement;
            }
            
            if (isInHistoryScreen) {
                sortedHistory.forEach(entry => {
                    const card = this.createHistoryCard(entry);
                    historyList.appendChild(card);
                });
            } else {
                console.warn('History list is not inside history screen, skipping append');
            }
        }
    },
    
    createHistoryCard(entry) {
        const card = document.createElement('div');
        card.className = 'history-card';
        
        const startTime = this.formatTimestamp(entry.startedAt);
        const endTime = entry.endedAt ? this.formatTimestamp(entry.endedAt) : null;
        
        const statusClass = entry.status === "CANCELLED" ? 'status-cancelled' : 'status-completed';
        const statusText = entry.status === "CANCELLED" ? 'CANCELLED' : 'COMPLETED';
        
        card.innerHTML = `
            <div class="history-card-header">
                <div class="history-card-title">
                    <span class="history-incident-type">${this.escapeHtml(entry.incidentType || 'Unknown Incident')}</span>
                    <span class="history-status-badge ${statusClass}">${statusText}</span>
                </div>
            </div>
            <div class="history-card-body">
                <div class="history-detail">
                    <span class="history-label">Location</span>
                    <span class="history-value">${this.escapeHtml(entry.location)}</span>
                </div>
                <div class="history-detail">
                    <span class="history-label">Start Time</span>
                    <span class="history-value">${startTime}</span>
                </div>
                ${endTime ? `
                <div class="history-detail">
                    <span class="history-label">End Time</span>
                    <span class="history-value">${endTime}</span>
                </div>
                ` : ''}
            </div>
        `;
        
        return card;
    },
    
    formatTimestamp(timestamp) {
        if (!timestamp) return 'N/A';
        
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        
        // Format based on how recent
        if (diffMins < 1) {
            return 'Just now';
        } else if (diffMins < 60) {
            return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
        } else if (diffHours < 24) {
            return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        } else if (diffDays < 7) {
            return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
        } else {
            // Full date format
            return date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        }
    },
    
    // ============================================
    // UTILITY FUNCTIONS
    // ============================================
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EmergencySystem;
}

