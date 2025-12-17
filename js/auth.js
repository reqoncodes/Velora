// ============================================
// AUTHENTICATION HANDLING
// ============================================
const Auth = {
    init() {
        // Get form elements
        this.loginForm = document.getElementById('loginForm');
        this.usernameInput = document.getElementById('username');
        this.passwordInput = document.getElementById('password');
        this.usernameError = document.getElementById('usernameError');
        this.passwordError = document.getElementById('passwordError');
        this.victimBtn = document.getElementById('victimBtn');
        this.responderBtn = document.getElementById('responderBtn');
        this.googleSignInBtn = document.getElementById('googleSignIn');
        this.googleError = document.getElementById('googleError');
        this.googleSuccess = document.getElementById('googleSuccess');
        
        // Check if buttons exist
        if (!this.victimBtn || !this.responderBtn) {
            console.error('❌ Role buttons not found!', {
                victimBtn: !!this.victimBtn,
                responderBtn: !!this.responderBtn
            });
            // Try again after a short delay (DOM might not be ready)
            setTimeout(() => {
                this.victimBtn = document.getElementById('victimBtn');
                this.responderBtn = document.getElementById('responderBtn');
                if (this.victimBtn && this.responderBtn) {
                    console.log('✅ Role buttons found on retry');
                    this.initRoleSelection();
                } else {
                    console.error('❌ Role buttons still not found after retry');
                }
            }, 100);
            return;
        }
        
        // Selected role
        this.selectedRole = null;
        
        // Initialize role selection
        this.initRoleSelection();
        
        // Initialize form submission
        this.initFormSubmission();
        
        // Initialize Google sign-in
        this.initGoogleSignIn();
        
        // Initialize forgot password
        this.initForgotPassword();
    },
    
    initRoleSelection() {
        if (!this.victimBtn || !this.responderBtn) {
            console.error('❌ Cannot initialize role selection - buttons not found');
            return;
        }
        
        console.log('✅ Initializing role selection buttons');
        
        // Remove any existing listeners by cloning
        const newVictimBtn = this.victimBtn.cloneNode(true);
        const newResponderBtn = this.responderBtn.cloneNode(true);
        this.victimBtn.parentNode.replaceChild(newVictimBtn, this.victimBtn);
        this.responderBtn.parentNode.replaceChild(newResponderBtn, this.responderBtn);
        this.victimBtn = newVictimBtn;
        this.responderBtn = newResponderBtn;
        
        // Add event listeners
        this.victimBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('👤 Victim button clicked');
            this.selectRole('victim');
        });
        
        this.responderBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('🚨 Responder button clicked');
            this.selectRole('responder');
        });
        
        // Ensure buttons are clickable
        this.victimBtn.style.pointerEvents = 'auto';
        this.victimBtn.style.cursor = 'pointer';
        this.responderBtn.style.pointerEvents = 'auto';
        this.responderBtn.style.cursor = 'pointer';
        
        console.log('✅ Role selection initialized');
    },
    
    selectRole(role) {
        // Remove selected class from both buttons
        this.victimBtn.classList.remove('selected');
        this.responderBtn.classList.remove('selected');
        
        // Add selected class to clicked button
        if (role === 'victim') {
            this.victimBtn.classList.add('selected');
            this.selectedRole = 'victim';
        } else if (role === 'responder') {
            this.responderBtn.classList.add('selected');
            this.selectedRole = 'responder';
        }
        
        console.log('Selected role:', this.selectedRole);
    },
    
    showError(errorElement, message) {
        errorElement.textContent = message;
        errorElement.classList.add('show');
    },
    
    hideError(errorElement) {
        errorElement.textContent = '';
        errorElement.classList.remove('show');
    },
    
    validateForm() {
        let isValid = true;
        
        // Clear previous errors
        this.hideError(this.usernameError);
        this.hideError(this.passwordError);
        this.usernameInput.classList.remove('error');
        this.passwordInput.classList.remove('error');
        
        // Validate username
        if (!this.usernameInput.value.trim()) {
            this.showError(this.usernameError, 'Username is required');
            this.usernameInput.classList.add('error');
            isValid = false;
        }
        
        // Validate password
        if (!this.passwordInput.value.trim()) {
            this.showError(this.passwordError, 'Password is required');
            this.passwordInput.classList.add('error');
            isValid = false;
        }
        
        // Validate role selection
        if (!this.selectedRole) {
            alert('Please select your role (Victim or Responder)');
            isValid = false;
        }
        
        return isValid;
    },
    
    initFormSubmission() {
        this.loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            if (this.validateForm()) {
                const username = this.usernameInput.value.trim();
                const password = this.passwordInput.value;
                
                // Update global state
                AppState.isAuthenticated = true;
                AppState.username = username;
                AppState.role = this.selectedRole;
                AppState.status = "IDLE";
                
                console.log('Login successful');
                console.log('Username:', username);
                console.log('Role:', AppState.role);
                
                // Route immediately (UI-based, not DB-based)
                this.routeAfterLogin();
                
                // Fire-and-forget data loading (non-blocking)
                if (typeof FirebaseDB !== 'undefined') {
                    loadContacts().catch(err => console.error('Error loading contacts:', err));
                    loadSettings().catch(err => console.error('Error loading settings:', err));
                    loadEmergencyHistory().catch(err => console.error('Error loading history:', err));
                }
            }
        });
        
        // Clear errors on input
        this.usernameInput.addEventListener('input', () => {
            this.hideError(this.usernameError);
            this.usernameInput.classList.remove('error');
        });
        
        this.passwordInput.addEventListener('input', () => {
            this.hideError(this.passwordError);
            this.passwordInput.classList.remove('error');
        });
    },
    
    routeAfterLogin() {
        console.log('Routing after login, role:', AppState.role);
        console.log('Router available:', typeof Router !== 'undefined');
        
        // Route based on role
        if (AppState.role === 'responder') {
            console.log('Routing to responder dashboard');
            Router.showScreen('responder-dashboard');
            if (typeof ResponderSystem !== 'undefined') {
                ResponderSystem.init();
            }
        } else {
            console.log('Routing to victim dashboard');
            Router.showScreen('victim-dashboard');
            if (typeof VictimDashboard !== 'undefined') {
                VictimDashboard.init();
            }
        }
    },
    
    validateEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },
    
    initGoogleSignIn() {
        this.googleSignInBtn.addEventListener('click', () => {
            // Hide previous messages
            this.hideError(this.googleError);
            this.googleSuccess.style.display = 'none';
            
            // Check if role is selected
            if (!this.selectedRole) {
                alert('Please select your role (Victim or Responder) before signing in');
                return;
            }
            
            // Prompt for email (simulating Google sign-in flow)
            const email = prompt('Enter your email address:');
            
            if (!email) {
                return; // User cancelled
            }
            
            if (!this.validateEmail(email)) {
                this.showError(this.googleError, 'Please enter a valid email address');
                return;
            }
            
            // Update global state
            AppState.isAuthenticated = true;
            AppState.username = email.split('@')[0]; // Use email prefix as username
            AppState.role = this.selectedRole;
            AppState.status = "IDLE";
            
            // Simulate successful sign-in
            console.log('Google Sign-In successful');
            console.log('Email:', email);
            console.log('Role:', AppState.role);
            
            // Show success message briefly
            const successMessage = this.googleSuccess.querySelector('.success-message');
            successMessage.textContent = `Signed in as: ${email}`;
            this.googleSuccess.style.display = 'block';
            
            // Route based on role after short delay
            setTimeout(() => {
                this.googleSuccess.style.display = 'none';
                if (AppState.role === 'responder') {
                    Router.showScreen('responder-dashboard');
                    if (typeof ResponderSystem !== 'undefined') {
                        ResponderSystem.init();
                    }
                } else {
                    Router.showScreen('victim-dashboard');
                    if (typeof VictimDashboard !== 'undefined') {
                        VictimDashboard.init();
                    }
                }
            }, 1000);
        });
    },
    
    initForgotPassword() {
        const forgotPasswordLink = document.getElementById('forgotPasswordLink');
        
        if (forgotPasswordLink) {
            forgotPasswordLink.addEventListener('click', (e) => {
                e.preventDefault();
                
                // Prompt for email (simulating forgot password flow)
                const email = prompt('Enter your email address to reset your password:');
                
                if (!email) {
                    return; // User cancelled
                }
                
                // Validate email
                if (!this.validateEmail(email)) {
                    alert('Please enter a valid email address');
                    return;
                }
                
                // Simulate password reset
                console.log('Forgot Password requested');
                console.log('Email:', email);
                
                // Show success message
                alert(`Password reset link has been sent to ${email}`);
                
                // In a real app, this would make an API call to send reset email
            });
        }
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Auth;
}

