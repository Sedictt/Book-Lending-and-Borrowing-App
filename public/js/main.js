// PLV BookSwap - Main Application Logic
class App {
    constructor() {
        this.currentSection = 'home';
        this.init();
    }

    async init() {
        this.setupEventListeners();
        this.setupNavigation();
        this.setupModals();
        this.handleInitialRoute();
        await this.loadPlatformStats();
        this.hideLoadingScreen();
    }

    setupEventListeners() {
        // Get started button
        const getStartedBtn = document.getElementById('get-started-btn');
        if (getStartedBtn) {
            getStartedBtn.addEventListener('click', () => {
                if (authManager.isAuthenticated) {
                    this.navigateToSection('books');
                } else {
                    authManager.openModal('register-modal');
                }
            });
        }

        // Mobile navigation toggle
        const navToggle = document.getElementById('nav-toggle');
        const navMenu = document.getElementById('nav-menu');
        
        if (navToggle && navMenu) {
            navToggle.addEventListener('click', () => {
                navMenu.classList.toggle('active');
            });
        }

        // Profile link in dropdown
        const profileLink = document.getElementById('profile-link');
        if (profileLink) {
            profileLink.addEventListener('click', () => {
                this.navigateToSection('profile');
            });
        }

        // Window resize handler
        window.addEventListener('resize', this.handleResize.bind(this));

        // Hash change handler
        window.addEventListener('hashchange', this.handleHashChange.bind(this));
    }

    setupNavigation() {
        const navLinks = document.querySelectorAll('.nav-link[data-section]');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.getAttribute('data-section');
                this.navigateToSection(section);
            });
        });
    }

    setupModals() {
        // Modal close buttons
        const modalCloses = document.querySelectorAll('.modal-close');
        modalCloses.forEach(closeBtn => {
            closeBtn.addEventListener('click', () => {
                const modalId = closeBtn.getAttribute('data-modal');
                if (modalId) {
                    this.closeModal(modalId);
                }
            });
        });

        // Close modal on backdrop click
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                    document.body.style.overflow = '';
                }
            });
        });

        // Escape key to close modals
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const activeModal = document.querySelector('.modal.active');
                if (activeModal) {
                    activeModal.classList.remove('active');
                    document.body.style.overflow = '';
                }
            }
        });
    }

    navigateToSection(sectionName) {
        // Check authentication for protected sections
        const protectedSections = ['requests', 'transactions', 'profile', 'notifications'];
        if (protectedSections.includes(sectionName) && !authManager.requireAuth()) {
            return;
        }

        // Hide all sections
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });

        // Show target section
        const targetSection = document.getElementById(`${sectionName}-section`);
        if (targetSection) {
            targetSection.classList.add('active');
            this.currentSection = sectionName;
        }

        // Update navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });

        const navLink = document.querySelector(`[data-section="${sectionName}"]`);
        if (navLink) {
            navLink.classList.add('active');
        }

        // Update URL hash
        window.location.hash = sectionName;

        // Load section-specific data
        this.loadSectionData(sectionName);

        // Close mobile menu if open
        const navMenu = document.getElementById('nav-menu');
        if (navMenu) {
            navMenu.classList.remove('active');
        }
    }

    async loadSectionData(sectionName) {
        switch (sectionName) {
            case 'books':
                if (booksManager) {
                    await booksManager.loadBooks(true);
                }
                break;
            case 'requests':
                if (requestManager) {
                    await requestManager.loadRequests();
                }
                break;
            case 'transactions':
                await this.loadTransactions();
                break;
            case 'profile':
                await this.loadProfile();
                break;
            case 'notifications':
                await this.loadNotifications();
                break;
        }
    }

    async loadTransactions() {
        if (!authManager.isAuthenticated) return;

        try {
            const transactions = await api.getTransactions();
            this.renderTransactions(transactions);
        } catch (error) {
            console.error('Failed to load transactions:', error);
        }
    }

    renderTransactions(transactions) {
        const borrowingList = document.getElementById('borrowing-list');
        const lendingList = document.getElementById('lending-list');
        const historyList = document.getElementById('history-list');

        if (!transactions || transactions.length === 0) {
            const emptyMessage = `
                <div class="empty-state">
                    <i class="fas fa-exchange-alt"></i>
                    <h3>No transactions yet</h3>
                    <p>Start by browsing books or adding your own!</p>
                </div>
            `;
            
            if (borrowingList) borrowingList.innerHTML = emptyMessage;
            if (lendingList) lendingList.innerHTML = emptyMessage;
            if (historyList) historyList.innerHTML = emptyMessage;
            return;
        }

        const borrowing = transactions.filter(t => t.type === 'borrowing' && t.status !== 'completed');
        const lending = transactions.filter(t => t.type === 'lending' && t.status !== 'completed');
        const history = transactions.filter(t => t.status === 'completed');

        if (borrowingList) {
            borrowingList.innerHTML = borrowing.map(t => this.createTransactionCard(t)).join('');
        }
        if (lendingList) {
            lendingList.innerHTML = lending.map(t => this.createTransactionCard(t)).join('');
        }
        if (historyList) {
            historyList.innerHTML = history.map(t => this.createTransactionCard(t)).join('');
        }

        // Setup transaction tabs
        this.setupTransactionTabs();
    }

    createTransactionCard(transaction) {
        return `
            <div class="transaction-card">
                <div class="transaction-info">
                    <h4>${transaction.book_title}</h4>
                    <div class="transaction-meta">
                        <span>with ${transaction.other_user_name}</span>
                        <span>${new Date(transaction.created_at).toLocaleDateString()}</span>
                    </div>
                </div>
                <div class="transaction-actions">
                    <span class="transaction-status status-${transaction.status}">
                        ${this.formatTransactionStatus(transaction.status)}
                    </span>
                    ${this.getTransactionActions(transaction)}
                </div>
            </div>
        `;
    }

    formatTransactionStatus(status) {
        const statuses = {
            'pending': 'Pending',
            'approved': 'Approved',
            'borrowed': 'Borrowed',
            'completed': 'Completed',
            'cancelled': 'Cancelled'
        };
        return statuses[status] || status;
    }

    getTransactionActions(transaction) {
        // Return appropriate action buttons based on transaction status and user role
        let actions = '';
        
        if (transaction.type === 'lending' && transaction.status === 'pending') {
            actions += `
                <button class="btn btn-primary btn-sm" onclick="app.approveTransaction(${transaction.id})">
                    Approve
                </button>
                <button class="btn btn-outline btn-sm" onclick="app.rejectTransaction(${transaction.id})">
                    Reject
                </button>
            `;
        }
        
        return actions;
    }

    setupTransactionTabs() {
        const tabBtns = document.querySelectorAll('.transaction-tabs .tab-btn');
        const tabContents = document.querySelectorAll('.transactions-content .tab-content');

        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const tabName = btn.getAttribute('data-tab');
                
                // Update active tab button
                tabBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                // Update active tab content
                tabContents.forEach(content => {
                    content.classList.remove('active');
                    if (content.id === `${tabName}-tab`) {
                        content.classList.add('active');
                    }
                });
            });
        });
    }

    async loadProfile() {
        if (!authManager.isAuthenticated) return;

        try {
            const profileData = await api.get('/auth/profile');
            this.renderProfile(profileData.user, profileData.stats);
        } catch (error) {
            console.error('Failed to load profile:', error);
            // Fallback to basic user data
            const user = authManager.getCurrentUser();
            if (user) {
                this.renderProfile(user, { books_count: 0, transactions_count: 0, average_rating: 0, credits: 100 });
            }
        }
    }

    renderProfile(profile, stats) {
        // Use profile data if available, fallback to current user
        const userData = profile || authManager.getCurrentUser();
        if (!userData) return;

        // Update profile header information
        const profileName = document.getElementById('profile-name');
        const profileEmail = document.getElementById('profile-email');
        const profileStudentId = document.getElementById('profile-student-id');
        const profileProgram = document.getElementById('profile-program');
        const verificationBadge = document.getElementById('verification-badge');

        if (profileName) profileName.textContent = `${userData.firstname} ${userData.lastname}`;
        if (profileEmail) profileEmail.textContent = userData.email;
        if (profileStudentId) profileStudentId.textContent = `Student ID: ${userData.student_id}`;
        if (profileProgram) profileProgram.textContent = userData.program;

        // Update verification badge
        if (verificationBadge) {
            const isVerified = userData.is_verified !== undefined ? userData.is_verified : true;
            verificationBadge.className = `verification-badge ${isVerified ? 'verified' : 'unverified'}`;
            verificationBadge.innerHTML = `
                <i class="fas fa-${isVerified ? 'check-circle' : 'exclamation-triangle'}"></i>
                <span>${isVerified ? 'Verified' : 'Not Verified'}</span>
            `;
        }

        // Update credits
        const userCredits = document.getElementById('user-credits');
        if (userCredits) {
            const credits = userData.credits || stats.credits || 100;
            this.animateNumber(userCredits, credits);
        }

        // Update profile stats
        const userBooks = document.getElementById('user-books');
        const userTransactions = document.getElementById('user-transactions');
        const userRating = document.getElementById('user-rating');

        if (userBooks) this.animateNumber(userBooks, stats.books_count || 0);
        if (userTransactions) this.animateNumber(userTransactions, stats.transactions_count || 0);
        if (userRating) this.animateNumber(userRating, stats.average_rating || 0, 1);

        // Setup profile tabs
        this.setupProfileTabs();
    }

    setupProfileTabs() {
        const tabBtns = document.querySelectorAll('.profile-tabs .tab-btn');
        
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const tabName = btn.getAttribute('data-tab');
                
                // Update active tab button
                tabBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                // Load tab content
                this.loadProfileTabContent(tabName);
            });
        });
    }

    loadProfileTabContent(tabName) {
        const tabContent = document.querySelector('.profile-tab-content');
        if (!tabContent) return;

        switch (tabName) {
            case 'info':
                tabContent.innerHTML = this.getPersonalInfoTab();
                break;
            case 'books':
                tabContent.innerHTML = this.getMyBooksTab();
                break;
            case 'reviews':
                tabContent.innerHTML = this.getReviewsTab();
                break;
            case 'settings':
                tabContent.innerHTML = this.getSettingsTab();
                this.setupSettingsEventListeners();
                break;
        }
    }

    getPersonalInfoTab() {
        const user = authManager.getCurrentUser();
        if (!user) return '';

        return `
            <div class="profile-info-content">
                <h3>Personal Information</h3>
                <div class="info-grid">
                    <div class="info-item">
                        <label>Full Name</label>
                        <p>${user.firstname} ${user.lastname}</p>
                    </div>
                    <div class="info-item">
                        <label>Email</label>
                        <p>${user.email}</p>
                    </div>
                    <div class="info-item">
                        <label>Student ID</label>
                        <p>${user.student_id}</p>
                    </div>
                    <div class="info-item">
                        <label>Program</label>
                        <p>${user.program}</p>
                    </div>
                    <div class="info-item">
                        <label>Member Since</label>
                        <p>${new Date(user.created_at).toLocaleDateString()}</p>
                    </div>
                </div>
            </div>
        `;
    }

    getMyBooksTab() {
        return `
            <div class="my-books-content">
                <h3>My Books</h3>
                <p>Loading your books...</p>
            </div>
        `;
    }

    getReviewsTab() {
        return `
            <div class="reviews-content">
                <h3>Reviews & Ratings</h3>
                <p>Loading reviews...</p>
            </div>
        `;
    }

    getSettingsTab() {
        const user = authManager.getCurrentUser();
        const isVerified = user ? true : false; // Assume verified if logged in
        
        return `
            <div class="settings-content">
                <h3>Account Settings</h3>
                
                <div class="settings-section">
                    <h4>Account Verification</h4>
                    <div class="verification-status">
                        <div class="status-indicator ${isVerified ? 'verified' : 'unverified'}">
                            <i class="fas fa-${isVerified ? 'check-circle' : 'exclamation-triangle'}"></i>
                            <span>${isVerified ? 'Account Verified' : 'Account Not Verified'}</span>
                        </div>
                        <p class="status-description">
                            ${isVerified 
                                ? 'Your account has been successfully verified. You can re-verify using a different method if needed.'
                                : 'Please verify your account to access all features and build trust with other users.'
                            }
                        </p>
                    </div>
                    
                    <div class="verification-actions">
                        <button class="btn btn-primary" id="reverify-account">
                            <i class="fas fa-shield-alt"></i>
                            ${isVerified ? 'Re-verify Account' : 'Verify Account'}
                        </button>
                        ${isVerified ? `
                            <button class="btn btn-outline" id="change-verification-method">
                                <i class="fas fa-exchange-alt"></i>
                                Change Verification Method
                            </button>
                        ` : ''}
                    </div>
                    
                    <div class="verification-methods-info">
                        <h5>Available Verification Methods:</h5>
                        <div class="method-list">
                            <div class="method-item">
                                <i class="fas fa-envelope"></i>
                                <div class="method-details">
                                    <strong>Email OTP</strong>
                                    <span>Quick verification via email code</span>
                                </div>
                            </div>
                            <div class="method-item">
                                <i class="fas fa-id-card"></i>
                                <div class="method-details">
                                    <strong>Document Verification</strong>
                                    <span>Upload COR or School ID for secure verification</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="settings-section">
                    <h4>Notifications</h4>
                    <label class="toggle">
                        <input type="checkbox" checked>
                        <span>Email notifications</span>
                    </label>
                    <label class="toggle">
                        <input type="checkbox" checked>
                        <span>Transaction updates</span>
                    </label>
                </div>
                
                <div class="settings-section">
                    <h4>Privacy</h4>
                    <label class="toggle">
                        <input type="checkbox" checked>
                        <span>Show profile to other users</span>
                    </label>
                </div>
            </div>
        `;
    }

    setupSettingsEventListeners() {
        // Re-verify account button
        const reverifyBtn = document.getElementById('reverify-account');
        if (reverifyBtn) {
            reverifyBtn.addEventListener('click', () => {
                this.handleReverifyAccount();
            });
        }

        // Change verification method button
        const changeMethodBtn = document.getElementById('change-verification-method');
        if (changeMethodBtn) {
            changeMethodBtn.addEventListener('click', () => {
                this.handleChangeVerificationMethod();
            });
        }
    }

    handleReverifyAccount() {
        // Set pending email for verification flow
        const user = authManager.getCurrentUser();
        if (user) {
            authManager.pendingEmail = user.email;
            authManager.openModal('verification-choice-modal');
        }
    }

    handleChangeVerificationMethod() {
        // Same as re-verify but with different messaging
        this.handleReverifyAccount();
    }

    async loadNotifications() {
        if (!authManager.isAuthenticated) return;

        try {
            const notifications = await api.getNotifications();
            this.renderNotifications(notifications);
            this.updateNotificationBadge(notifications);
        } catch (error) {
            console.error('Failed to load notifications:', error);
        }
    }

    renderNotifications(notifications) {
        const notificationsList = document.getElementById('notifications-list');
        if (!notificationsList) return;

        if (!notifications || notifications.length === 0) {
            notificationsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-bell"></i>
                    <h3>No notifications</h3>
                    <p>You're all caught up!</p>
                </div>
            `;
            return;
        }

        notificationsList.innerHTML = notifications.map(notification => `
            <div class="notification-card ${notification.read ? '' : 'unread'}">
                <div class="notification-icon">
                    <i class="fas fa-${this.getNotificationIcon(notification.type)}"></i>
                </div>
                <div class="notification-content">
                    <div class="notification-title">${notification.title}</div>
                    <div class="notification-message">${notification.message}</div>
                    <div class="notification-time">${this.formatTime(notification.created_at)}</div>
                </div>
            </div>
        `).join('');
    }

    getNotificationIcon(type) {
        const icons = {
            'transaction': 'exchange-alt',
            'book': 'book',
            'message': 'envelope',
            'system': 'cog'
        };
        return icons[type] || 'bell';
    }

    updateNotificationBadge(notifications) {
        const badge = document.getElementById('notification-badge');
        if (badge) {
            const unreadCount = notifications.filter(n => !n.read).length;
            badge.textContent = unreadCount;
            badge.style.display = unreadCount > 0 ? 'block' : 'none';
        }
    }

    async loadPlatformStats() {
        try {
            const stats = await api.getPlatformStats();
            this.updateStatsDisplay(stats);
        } catch (error) {
            console.error('Failed to load platform stats:', error);
        }
    }

    updateStatsDisplay(stats) {
        const totalUsers = document.getElementById('total-users');
        const totalBooks = document.getElementById('total-books');
        const totalTransactions = document.getElementById('total-transactions');
        const avgRating = document.getElementById('avg-rating');

        if (totalUsers) this.animateNumber(totalUsers, stats.total_users || 0);
        if (totalBooks) this.animateNumber(totalBooks, stats.total_books || 0);
        if (totalTransactions) this.animateNumber(totalTransactions, stats.total_transactions || 0);
        if (avgRating) this.animateNumber(avgRating, stats.average_rating || 0, 1);
    }

    animateNumber(element, target, decimals = 0) {
        const start = 0;
        const duration = 2000;
        const startTime = performance.now();

        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const current = start + (target - start) * this.easeOutQuart(progress);
            element.textContent = decimals > 0 ? current.toFixed(decimals) : Math.floor(current);

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        requestAnimationFrame(animate);
    }

    easeOutQuart(t) {
        return 1 - Math.pow(1 - t, 4);
    }

    handleInitialRoute() {
        const hash = window.location.hash.slice(1);
        if (hash) {
            this.navigateToSection(hash);
        } else {
            this.navigateToSection('home');
        }
    }

    handleHashChange() {
        const hash = window.location.hash.slice(1);
        if (hash) {
            this.navigateToSection(hash);
        }
    }

    handleResize() {
        // Handle responsive behavior
        const navMenu = document.getElementById('nav-menu');
        if (window.innerWidth > 768 && navMenu) {
            navMenu.classList.remove('active');
        }
    }

    hideLoadingScreen() {
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            setTimeout(() => {
                loadingScreen.classList.add('hidden');
            }, 1000);
        }
    }

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    formatTime(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;

        if (diff < 60000) return 'Just now';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
        return date.toLocaleDateString();
    }

    async approveTransaction(transactionId) {
        try {
            await api.updateTransactionStatus(transactionId, 'approved');
            this.loadTransactions();
            authManager.showToast('Transaction approved!', 'success');
        } catch (error) {
            authManager.showToast(error.message, 'error');
        }
    }

    async rejectTransaction(transactionId) {
        try {
            await api.updateTransactionStatus(transactionId, 'cancelled');
            this.loadTransactions();
            authManager.showToast('Transaction rejected', 'info');
        } catch (error) {
            authManager.showToast(error.message, 'error');
        }
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
