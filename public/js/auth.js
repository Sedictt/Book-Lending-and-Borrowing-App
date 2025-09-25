// PLV BookSwap - Authentication Management
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.isAuthenticated = false;
        this.init();
    }

    async init() {
        // Check if user is already logged in
        const token = localStorage.getItem('token');
        if (token) {
            try {
                const response = await api.verifyToken();
                this.setUser(response.user);
                this.updateUI();
            } catch (error) {
                console.error('Token verification failed:', error);
                this.logout();
            }
        }
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Login form
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', this.handleLogin.bind(this));
        }

        // Register form
        const registerForm = document.getElementById('register-form');
        if (registerForm) {
            registerForm.addEventListener('submit', this.handleRegister.bind(this));
        }

        // OTP form
        const otpForm = document.getElementById('otp-form');
        if (otpForm) {
            otpForm.addEventListener('submit', this.handleOTPVerification.bind(this));
        }

        // Modal switches
        const switchToRegister = document.getElementById('switch-to-register');
        const switchToLogin = document.getElementById('switch-to-login');
        
        if (switchToRegister) {
            switchToRegister.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeModal('login-modal');
                this.openModal('register-modal');
            });
        }

        if (switchToLogin) {
            switchToLogin.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeModal('register-modal');
                this.openModal('login-modal');
            });
        }

        // Resend OTP
        const resendOTP = document.getElementById('resend-otp');
        if (resendOTP) {
            resendOTP.addEventListener('click', this.handleResendOTP.bind(this));
        }

        // Logout
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', this.logout.bind(this));
        }

        // Login/Register buttons
        const loginBtn = document.getElementById('login-btn');
        const registerBtn = document.getElementById('register-btn');

        if (loginBtn) {
            loginBtn.addEventListener('click', () => this.openModal('login-modal'));
        }

        if (registerBtn) {
            registerBtn.addEventListener('click', () => this.openModal('register-modal'));
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const email = formData.get('email');
        const password = formData.get('password');

        try {
            this.showLoading(e.target);
            const response = await api.login(email, password);
            
            if (response.token) {
                api.setToken(response.token);
                this.setUser(response.user);
                this.closeModal('login-modal');
                this.updateUI();
                this.showToast('Login successful!', 'success');
            }
        } catch (error) {
            this.showToast(error.message, 'error');
        } finally {
            this.hideLoading(e.target);
        }
    }

    async handleRegister(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const userData = {
            firstname: formData.get('firstname'),
            lastname: formData.get('lastname'),
            email: formData.get('email'),
            student_id: formData.get('student_id'),
            program: formData.get('program'),
            password: formData.get('password'),
            confirm_password: formData.get('confirm_password')
        };

        // Validate passwords match
        if (userData.password !== userData.confirm_password) {
            this.showToast('Passwords do not match', 'error');
            return;
        }

        // Validate PLV email
        if (!userData.email.endsWith('@plv.edu.ph')) {
            this.showToast('Please use your PLV email address (@plv.edu.ph)', 'error');
            return;
        }

        try {
            this.showLoading(e.target);
            await api.register(userData);
            
            this.closeModal('register-modal');
            this.openModal('otp-modal');
            this.pendingEmail = userData.email;
            this.showToast('Registration successful! Please check your email for verification code.', 'success');
        } catch (error) {
            this.showToast(error.message, 'error');
        } finally {
            this.hideLoading(e.target);
        }
    }

    async handleOTPVerification(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const otp = formData.get('otp');

        if (!this.pendingEmail) {
            this.showToast('Session expired. Please register again.', 'error');
            this.closeModal('otp-modal');
            return;
        }

        try {
            this.showLoading(e.target);
            const response = await api.verifyOTP(this.pendingEmail, otp);
            
            if (response.token) {
                api.setToken(response.token);
                this.setUser(response.user);
                this.closeModal('otp-modal');
                this.updateUI();
                this.showToast('Email verified successfully! Welcome to PLV BookSwap!', 'success');
                this.pendingEmail = null;
            }
        } catch (error) {
            this.showToast(error.message, 'error');
        } finally {
            this.hideLoading(e.target);
        }
    }

    async handleResendOTP(e) {
        e.preventDefault();
        
        if (!this.pendingEmail) {
            this.showToast('Session expired. Please register again.', 'error');
            return;
        }

        try {
            // Assuming we have a resend OTP endpoint
            await api.post('/auth/resend-otp', { email: this.pendingEmail }, { auth: false });
            this.showToast('Verification code resent!', 'success');
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    setUser(user) {
        this.currentUser = user;
        this.isAuthenticated = true;
    }

    logout() {
        api.logout();
        this.currentUser = null;
        this.isAuthenticated = false;
        this.updateUI();
        this.showToast('Logged out successfully', 'info');
        
        // Redirect to home if on protected page
        if (window.location.hash && window.location.hash !== '#home') {
            window.location.hash = '#home';
        }
    }

    updateUI() {
        const navAuth = document.getElementById('nav-auth');
        const navUser = document.getElementById('nav-user');
        const profileName = document.getElementById('profile-name');
        const profileEmail = document.getElementById('profile-email');

        if (this.isAuthenticated && this.currentUser) {
            // Hide auth buttons, show user menu
            if (navAuth) navAuth.classList.add('hidden');
            if (navUser) navUser.classList.remove('hidden');
            
            // Update profile info
            if (profileName) {
                profileName.textContent = `${this.currentUser.firstname} ${this.currentUser.lastname}`;
            }
            if (profileEmail) {
                profileEmail.textContent = this.currentUser.email;
            }

            // Update user avatar
            const userAvatar = document.getElementById('user-avatar');
            if (userAvatar && this.currentUser.profile_image) {
                userAvatar.innerHTML = `<img src="${this.currentUser.profile_image}" alt="Profile">`;
            }
        } else {
            // Show auth buttons, hide user menu
            if (navAuth) navAuth.classList.remove('hidden');
            if (navUser) navUser.classList.add('hidden');
        }
    }

    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
            
            // Reset form
            const form = modal.querySelector('form');
            if (form) form.reset();
        }
    }

    showLoading(form) {
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
        }
    }

    hideLoading(form) {
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = false;
            // Restore original text based on form
            if (form.id === 'login-form') {
                submitBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Login';
            } else if (form.id === 'register-form') {
                submitBtn.innerHTML = '<i class="fas fa-user-plus"></i> Register';
            } else if (form.id === 'otp-form') {
                submitBtn.innerHTML = '<i class="fas fa-check"></i> Verify Email';
            }
        }
    }

    showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toast-container');
        if (!toastContainer) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <div class="toast-message">${message}</div>
                <button class="toast-close" onclick="this.parentElement.parentElement.remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;

        toastContainer.appendChild(toast);

        // Show toast
        setTimeout(() => toast.classList.add('show'), 100);

        // Auto remove after 5 seconds
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 5000);
    }

    // Check if user is authenticated
    requireAuth() {
        if (!this.isAuthenticated) {
            this.openModal('login-modal');
            return false;
        }
        return true;
    }

    // Get current user
    getCurrentUser() {
        return this.currentUser;
    }
}

// Initialize auth manager
const authManager = new AuthManager();

// Global access
window.authManager = authManager;
