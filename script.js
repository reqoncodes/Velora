// ============================================
// RADAR BACKGROUND ANIMATION
// ============================================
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
function initRadarCircles() {
    // Create 8-12 circles initially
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

// ============================================
// ROLE SELECTION
// ============================================
let selectedRole = null;

const victimBtn = document.getElementById('victimBtn');
const responderBtn = document.getElementById('responderBtn');

function selectRole(role) {
    // Remove selected class from both buttons
    victimBtn.classList.remove('selected');
    responderBtn.classList.remove('selected');
    
    // Add selected class to clicked button
    if (role === 'victim') {
        victimBtn.classList.add('selected');
        selectedRole = 'victim';
    } else if (role === 'responder') {
        responderBtn.classList.add('selected');
        selectedRole = 'responder';
    }
    
    // Console log for debugging
    console.log('Selected role:', selectedRole);
}

victimBtn.addEventListener('click', () => {
    selectRole('victim');
});

responderBtn.addEventListener('click', () => {
    selectRole('responder');
});

// ============================================
// FORM VALIDATION & LOGIN
// ============================================
const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const usernameError = document.getElementById('usernameError');
const passwordError = document.getElementById('passwordError');
const signInBtn = document.getElementById('signInBtn');

function showError(errorElement, message) {
    errorElement.textContent = message;
    errorElement.classList.add('show');
}

function hideError(errorElement) {
    errorElement.textContent = '';
    errorElement.classList.remove('show');
}

function validateForm() {
    let isValid = true;
    
    // Clear previous errors
    hideError(usernameError);
    hideError(passwordError);
    usernameInput.classList.remove('error');
    passwordInput.classList.remove('error');
    
    // Validate username
    if (!usernameInput.value.trim()) {
        showError(usernameError, 'Username is required');
        usernameInput.classList.add('error');
        isValid = false;
    }
    
    // Validate password
    if (!passwordInput.value.trim()) {
        showError(passwordError, 'Password is required');
        passwordInput.classList.add('error');
        isValid = false;
    }
    
    return isValid;
}

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    if (validateForm()) {
        const username = usernameInput.value.trim();
        const password = passwordInput.value;
        
        console.log('Sign In clicked');
        console.log('Username:', username);
        console.log('Password:', password.length > 0 ? '***' : '');
        console.log('Selected role:', selectedRole || 'None');
        
        // Simulate login (placeholder)
        // In a real app, this would make an API call
    }
});

// Clear errors on input
usernameInput.addEventListener('input', () => {
    hideError(usernameError);
    usernameInput.classList.remove('error');
});

passwordInput.addEventListener('input', () => {
    hideError(passwordError);
    passwordInput.classList.remove('error');
});

// ============================================
// FORGOT PASSWORD
// ============================================
const forgotPasswordLink = document.getElementById('forgotPasswordLink');

forgotPasswordLink.addEventListener('click', (e) => {
    e.preventDefault();
    
    // Prompt for email (simulating forgot password flow)
    const email = prompt('Enter your email address to reset your password:');
    
    if (!email) {
        return; // User cancelled
    }
    
    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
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

// ============================================
// GOOGLE SIGN-IN
// ============================================
const googleSignInBtn = document.getElementById('googleSignIn');
const googleError = document.getElementById('googleError');
const googleSuccess = document.getElementById('googleSuccess');

function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

googleSignInBtn.addEventListener('click', () => {
    // Hide previous messages
    hideError(googleError);
    googleSuccess.style.display = 'none';
    
    // Prompt for email (simulating Google sign-in flow)
    const email = prompt('Enter your email address:');
    
    if (!email) {
        return; // User cancelled
    }
    
    if (!validateEmail(email)) {
        showError(googleError, 'Please enter a valid email address');
        return;
    }
    
    // Simulate successful sign-in
    console.log('Google Sign-In successful');
    console.log('Email:', email);
    console.log('Selected role:', selectedRole || 'None');
    
    // Show success message
    const successMessage = googleSuccess.querySelector('.success-message');
    successMessage.textContent = `Signed in as: ${email}`;
    googleSuccess.style.display = 'block';
    
    // Hide success message after 5 seconds
    setTimeout(() => {
        googleSuccess.style.display = 'none';
    }, 5000);
});


// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    // Initialize radar animation
    initRadarCircles();
    
    console.log('VELORA - Emergency Response System - Login Page Loaded');
});

// ============================================
// KEYBOARD ACCESSIBILITY
// ============================================
document.addEventListener('keydown', (e) => {
    // Allow Escape to deselect role
    if (e.key === 'Escape' && selectedRole) {
        victimBtn.classList.remove('selected');
        responderBtn.classList.remove('selected');
        selectedRole = null;
        console.log('Role deselected');
    }
});

