// PLV BookSwap - Books Management
class BooksManager {
    constructor() {
        this.currentBooks = [];
        this.currentPage = 1;
        this.booksPerPage = 12;
        this.currentFilters = {};
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadBooks();
    }

    setupEventListeners() {
        // Add book button
        const addBookBtn = document.getElementById('add-book-btn');
        if (addBookBtn) {
            addBookBtn.addEventListener('click', () => {
                if (authManager.requireAuth()) {
                    this.openAddBookModal();
                }
            });
        }

        // Add book form
        const addBookForm = document.getElementById('add-book-form');
        if (addBookForm) {
            addBookForm.addEventListener('submit', this.handleAddBook.bind(this));
        }

        // Search functionality
        const searchInput = document.getElementById('book-search');
        if (searchInput) {
            let searchTimeout;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    this.handleSearch(e.target.value);
                }, 500);
            });
        }

        // Filter functionality
        const filters = ['program-filter', 'condition-filter', 'availability-filter'];
        filters.forEach(filterId => {
            const filter = document.getElementById(filterId);
            if (filter) {
                filter.addEventListener('change', this.handleFilterChange.bind(this));
            }
        });

        // Load more books
        const loadMoreBtn = document.getElementById('load-more-books');
        if (loadMoreBtn) {
            loadMoreBtn.addEventListener('click', this.loadMoreBooks.bind(this));
        }

        // Book image preview
        const bookImageInput = document.getElementById('book-image');
        if (bookImageInput) {
            bookImageInput.addEventListener('change', this.handleImagePreview.bind(this));
        }

        // Browse books button (hero section)
        const browseBooksBtn = document.getElementById('browse-books-btn');
        if (browseBooksBtn) {
            browseBooksBtn.addEventListener('click', () => {
                this.navigateToSection('books');
            });
        }
    }

    async loadBooks(reset = true) {
        try {
            if (reset) {
                this.currentPage = 1;
                this.currentBooks = [];
            }

            const filters = {
                ...this.currentFilters,
                page: this.currentPage,
                limit: this.booksPerPage
            };

            const response = await api.getBooks(filters);
            
            if (reset) {
                this.currentBooks = response.books || [];
            } else {
                this.currentBooks = [...this.currentBooks, ...(response.books || [])];
            }

            this.renderBooks();
            this.updateLoadMoreButton(response.hasMore);
        } catch (error) {
            console.error('Failed to load books:', error);
            this.showToast('Failed to load books', 'error');
        }
    }

    async handleSearch(query) {
        try {
            if (query.trim()) {
                const response = await api.searchBooks(query, this.currentFilters);
                this.currentBooks = response.books || [];
            } else {
                await this.loadBooks();
                return;
            }
            
            this.renderBooks();
        } catch (error) {
            console.error('Search failed:', error);
            this.showToast('Search failed', 'error');
        }
    }

    handleFilterChange() {
        const programFilter = document.getElementById('program-filter');
        const conditionFilter = document.getElementById('condition-filter');
        const availabilityFilter = document.getElementById('availability-filter');

        this.currentFilters = {};

        if (programFilter && programFilter.value) {
            this.currentFilters.program = programFilter.value;
        }
        if (conditionFilter && conditionFilter.value) {
            this.currentFilters.condition = conditionFilter.value;
        }
        if (availabilityFilter && availabilityFilter.value) {
            this.currentFilters.availability = availabilityFilter.value;
        }

        this.loadBooks(true);
    }

    async loadMoreBooks() {
        this.currentPage++;
        await this.loadBooks(false);
    }

    renderBooks() {
        const booksGrid = document.getElementById('books-grid');
        if (!booksGrid) return;

        if (this.currentBooks.length === 0) {
            booksGrid.innerHTML = `
                <div class="no-books">
                    <i class="fas fa-book-open"></i>
                    <h3>No books found</h3>
                    <p>Try adjusting your search or filters</p>
                </div>
            `;
            return;
        }

        booksGrid.innerHTML = this.currentBooks.map(book => this.createBookCard(book)).join('');
    }

    createBookCard(book) {
        const isOwner = authManager.currentUser && authManager.currentUser.id === book.owner_id;
        const canBorrow = authManager.currentUser && !isOwner && book.status === 'available';

        return `
            <div class="book-card" data-book-id="${book.id}">
                <div class="book-image">
                    ${book.image_url ? 
                        `<img src="${book.image_url}" alt="${book.title}">` : 
                        '<i class="fas fa-book"></i>'
                    }
                </div>
                <div class="book-info">
                    <h3 class="book-title">${book.title}</h3>
                    <p class="book-author">by ${book.author}</p>
                    <div class="book-meta">
                        <span class="book-program">${book.program}</span>
                        <span class="book-condition">${this.formatCondition(book.condition)}</span>
                    </div>
                    <div class="book-details">
                        <p><strong>Course:</strong> ${book.course_code || 'N/A'}</p>
                        <p><strong>Edition:</strong> ${book.edition || 'N/A'}</p>
                        <p><strong>Owner:</strong> ${book.owner_name}</p>
                        <p><strong>Status:</strong> ${this.formatStatus(book.status)}</p>
                    </div>
                    <div class="book-actions">
                        ${canBorrow ? 
                            `<button class="btn btn-primary" onclick="booksManager.requestBook(${book.id})">
                                <i class="fas fa-hand-paper"></i> Request
                            </button>` : ''
                        }
                        ${isOwner ? 
                            `<button class="btn btn-outline" onclick="booksManager.editBook(${book.id})">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn btn-secondary" onclick="booksManager.deleteBook(${book.id})">
                                <i class="fas fa-trash"></i> Delete
                            </button>` : ''
                        }
                        <button class="btn btn-outline" onclick="booksManager.viewBookDetails(${book.id})">
                            <i class="fas fa-eye"></i> View
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    formatCondition(condition) {
        const conditions = {
            'excellent': 'Excellent',
            'good': 'Good',
            'fair': 'Fair'
        };
        return conditions[condition] || condition;
    }

    formatStatus(status) {
        const statuses = {
            'available': 'Available',
            'borrowed': 'Borrowed',
            'requested': 'Requested'
        };
        return statuses[status] || status;
    }

    openAddBookModal() {
        const modal = document.getElementById('add-book-modal');
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    closeAddBookModal() {
        const modal = document.getElementById('add-book-modal');
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
            
            // Reset form
            const form = document.getElementById('add-book-form');
            if (form) form.reset();
            
            // Clear image preview
            const preview = document.getElementById('book-image-preview');
            if (preview) preview.innerHTML = '';
        }
    }

    async handleAddBook(e) {
        e.preventDefault();
        
        if (!authManager.requireAuth()) return;

        const formData = new FormData(e.target);
        const bookData = {
            title: formData.get('title'),
            author: formData.get('author'),
            isbn: formData.get('isbn'),
            edition: formData.get('edition'),
            program: formData.get('program'),
            course_code: formData.get('course_code'),
            condition: formData.get('condition'),
            min_credit: parseInt(formData.get('min_credit')) || 0,
            description: formData.get('description')
        };

        try {
            this.showLoading(e.target);
            
            // Add book
            const response = await api.addBook(bookData);
            
            // Upload image if provided
            const imageFile = formData.get('image');
            if (imageFile && imageFile.size > 0) {
                await api.uploadBookImage(response.book.id, imageFile);
            }

            this.closeAddBookModal();
            this.loadBooks(true);
            this.showToast('Book added successfully!', 'success');
        } catch (error) {
            console.error('Failed to add book:', error);
            this.showToast(error.message, 'error');
        } finally {
            this.hideLoading(e.target);
        }
    }

    handleImagePreview(e) {
        const file = e.target.files[0];
        const preview = document.getElementById('book-image-preview');
        
        if (!preview) return;

        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                preview.innerHTML = `<img src="${e.target.result}" alt="Preview" style="max-width: 200px; max-height: 200px; object-fit: cover; border-radius: 8px;">`;
            };
            reader.readAsDataURL(file);
        } else {
            preview.innerHTML = '';
        }
    }

    async requestBook(bookId) {
        if (!authManager.requireAuth()) return;

        try {
            await api.createTransaction(bookId);
            this.showToast('Book request sent successfully!', 'success');
            this.loadBooks(true); // Refresh to update status
        } catch (error) {
            console.error('Failed to request book:', error);
            this.showToast(error.message, 'error');
        }
    }

    async deleteBook(bookId) {
        if (!authManager.requireAuth()) return;

        if (!confirm('Are you sure you want to delete this book?')) return;

        try {
            await api.deleteBook(bookId);
            this.loadBooks(true);
            this.showToast('Book deleted successfully!', 'success');
        } catch (error) {
            console.error('Failed to delete book:', error);
            this.showToast(error.message, 'error');
        }
    }

    editBook(bookId) {
        // TODO: Implement edit functionality
        this.showToast('Edit functionality coming soon!', 'info');
    }

    viewBookDetails(bookId) {
        // TODO: Implement book details modal
        this.showToast('Book details modal coming soon!', 'info');
    }

    updateLoadMoreButton(hasMore) {
        const loadMoreBtn = document.getElementById('load-more-books');
        if (loadMoreBtn) {
            if (hasMore) {
                loadMoreBtn.style.display = 'block';
            } else {
                loadMoreBtn.style.display = 'none';
            }
        }
    }

    navigateToSection(sectionName) {
        // Hide all sections
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });

        // Show target section
        const targetSection = document.getElementById(`${sectionName}-section`);
        if (targetSection) {
            targetSection.classList.add('active');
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
    }

    showLoading(form) {
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding Book...';
        }
    }

    hideLoading(form) {
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-plus"></i> Add Book';
        }
    }

    showToast(message, type = 'info') {
        // Use the same toast system as auth manager
        if (authManager && authManager.showToast) {
            authManager.showToast(message, type);
        }
    }
}

// Initialize books manager
const booksManager = new BooksManager();

// Global access
window.booksManager = booksManager;
