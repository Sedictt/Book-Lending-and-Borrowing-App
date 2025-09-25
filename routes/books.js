// PLV BookSwap - Books Routes
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { body, validationResult, query } = require('express-validator');

const { authenticateToken, optionalAuth } = require('../middleware/auth');
const { getConnection } = require('../config/database');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
        const uploadDir = path.join(__dirname, '..', 'uploads', 'books');
        try {
            await fs.mkdir(uploadDir, { recursive: true });
            cb(null, uploadDir);
        } catch (error) {
            cb(error);
        }
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'book-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif|webp/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'));
        }
    }
});

// Get all books with filtering and pagination
router.get('/', [
    optionalAuth,
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
    query('program').optional().isIn(['BSIT', 'BSA', 'BSED', 'BSENG']).withMessage('Invalid program'),
    query('condition').optional().isIn(['excellent', 'good', 'fair']).withMessage('Invalid condition'),
    query('availability').optional().isIn(['available', 'borrowed']).withMessage('Invalid availability')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                error: 'Validation failed', 
                details: errors.array() 
            });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const offset = (page - 1) * limit;

        const connection = await getConnection();

        // Build WHERE clause based on filters
        let whereConditions = ['b.status != "deleted"'];
        let queryParams = [];

        if (req.query.program) {
            whereConditions.push('b.program = ?');
            queryParams.push(req.query.program);
        }

        if (req.query.condition) {
            whereConditions.push('b.condition = ?');
            queryParams.push(req.query.condition);
        }

        if (req.query.availability) {
            if (req.query.availability === 'available') {
                whereConditions.push('b.status = "available"');
            } else if (req.query.availability === 'borrowed') {
                whereConditions.push('b.status = "borrowed"');
            }
        }

        // If user is authenticated, they can see their own books regardless of status
        if (req.user) {
            whereConditions = [`(${whereConditions.join(' AND ')}) OR b.owner_id = ?`];
            queryParams.push(req.user.id);
        }

        const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

        // Get books with owner information
        const [books] = await connection.execute(`
            SELECT 
                b.*,
                CONCAT(u.firstname, ' ', u.lastname) as owner_name,
                u.email as owner_email,
                u.program as owner_program
            FROM books b
            JOIN users u ON b.owner_id = u.id
            ${whereClause}
            ORDER BY b.created_at DESC
            LIMIT ? OFFSET ?
        `, [...queryParams, limit, offset]);

        // Get total count for pagination
        const [countResult] = await connection.execute(`
            SELECT COUNT(*) as total
            FROM books b
            JOIN users u ON b.owner_id = u.id
            ${whereClause}
        `, queryParams);

        await connection.end();

        const total = countResult[0].total;
        const hasMore = offset + limit < total;

        res.json({
            books: books.map(book => ({
                ...book,
                image_url: book.image_path ? `/uploads/books/${path.basename(book.image_path)}` : null
            })),
            pagination: {
                page,
                limit,
                total,
                hasMore,
                totalPages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error('Get books error:', error);
        res.status(500).json({ error: 'Failed to fetch books' });
    }
});

// Search books
router.get('/search', [
    optionalAuth,
    query('query').notEmpty().withMessage('Search query is required'),
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                error: 'Validation failed', 
                details: errors.array() 
            });
        }

        const searchQuery = req.query.query;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const offset = (page - 1) * limit;

        const connection = await getConnection();

        // Build search conditions
        const searchConditions = [
            'b.title LIKE ?',
            'b.author LIKE ?',
            'b.course_code LIKE ?',
            'b.description LIKE ?'
        ];

        const searchParams = Array(4).fill(`%${searchQuery}%`);

        let whereClause = `WHERE b.status != "deleted" AND (${searchConditions.join(' OR ')})`;
        let queryParams = [...searchParams];

        // Add filters
        if (req.query.program) {
            whereClause += ' AND b.program = ?';
            queryParams.push(req.query.program);
        }

        if (req.query.condition) {
            whereClause += ' AND b.condition = ?';
            queryParams.push(req.query.condition);
        }

        // Get search results
        const [books] = await connection.execute(`
            SELECT 
                b.*,
                CONCAT(u.firstname, ' ', u.lastname) as owner_name,
                u.email as owner_email,
                u.program as owner_program
            FROM books b
            JOIN users u ON b.owner_id = u.id
            ${whereClause}
            ORDER BY 
                CASE 
                    WHEN b.title LIKE ? THEN 1
                    WHEN b.author LIKE ? THEN 2
                    WHEN b.course_code LIKE ? THEN 3
                    ELSE 4
                END,
                b.created_at DESC
            LIMIT ? OFFSET ?
        `, [...queryParams, `%${searchQuery}%`, `%${searchQuery}%`, `%${searchQuery}%`, limit, offset]);

        // Get total count
        const [countResult] = await connection.execute(`
            SELECT COUNT(*) as total
            FROM books b
            JOIN users u ON b.owner_id = u.id
            ${whereClause}
        `, queryParams);

        await connection.end();

        const total = countResult[0].total;
        const hasMore = offset + limit < total;

        res.json({
            books: books.map(book => ({
                ...book,
                image_url: book.image_path ? `/uploads/books/${path.basename(book.image_path)}` : null
            })),
            pagination: {
                page,
                limit,
                total,
                hasMore,
                totalPages: Math.ceil(total / limit)
            },
            query: searchQuery
        });

    } catch (error) {
        console.error('Search books error:', error);
        res.status(500).json({ error: 'Search failed' });
    }
});

// Get single book
router.get('/:id', optionalAuth, async (req, res) => {
    try {
        const bookId = req.params.id;
        const connection = await getConnection();

        const [books] = await connection.execute(`
            SELECT 
                b.*,
                CONCAT(u.firstname, ' ', u.lastname) as owner_name,
                u.email as owner_email,
                u.program as owner_program,
                u.id as owner_id
            FROM books b
            JOIN users u ON b.owner_id = u.id
            WHERE b.id = ? AND b.status != "deleted"
        `, [bookId]);

        await connection.end();

        if (books.length === 0) {
            return res.status(404).json({ error: 'Book not found' });
        }

        const book = books[0];
        book.image_url = book.image_path ? `/uploads/books/${path.basename(book.image_path)}` : null;

        res.json({ book });

    } catch (error) {
        console.error('Get book error:', error);
        res.status(500).json({ error: 'Failed to fetch book' });
    }
});

// Add new book
router.post('/', [
    authenticateToken,
    body('title').trim().isLength({ min: 1 }).withMessage('Title is required'),
    body('author').trim().isLength({ min: 1 }).withMessage('Author is required'),
    body('program').isIn(['BSIT', 'BSA', 'BSED', 'BSENG']).withMessage('Invalid program'),
    body('condition').isIn(['excellent', 'good', 'fair']).withMessage('Invalid condition'),
    body('min_credit').optional().isInt({ min: 0 }).withMessage('Minimum credit must be a non-negative integer')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                error: 'Validation failed', 
                details: errors.array() 
            });
        }

        const {
            title,
            author,
            isbn,
            edition,
            program,
            course_code,
            condition,
            min_credit = 0,
            description
        } = req.body;

        const connection = await getConnection();

        const [result] = await connection.execute(`
            INSERT INTO books (
                owner_id, title, author, isbn, edition, program, 
                course_code, condition, min_credit, description, 
                status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', NOW())
        `, [
            req.user.id, title, author, isbn || null, edition || null,
            program, course_code || null, condition, min_credit, description || null
        ]);

        // Get the created book
        const [books] = await connection.execute(`
            SELECT 
                b.*,
                CONCAT(u.firstname, ' ', u.lastname) as owner_name
            FROM books b
            JOIN users u ON b.owner_id = u.id
            WHERE b.id = ?
        `, [result.insertId]);

        await connection.end();

        res.status(201).json({
            message: 'Book added successfully',
            book: books[0]
        });

    } catch (error) {
        console.error('Add book error:', error);
        res.status(500).json({ error: 'Failed to add book' });
    }
});

// Upload book image
router.post('/:id/image', [
    authenticateToken,
    upload.single('image')
], async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No image file provided' });
        }

        const bookId = req.params.id;
        const connection = await getConnection();

        // Check if user owns the book
        const [books] = await connection.execute(
            'SELECT * FROM books WHERE id = ? AND owner_id = ?',
            [bookId, req.user.id]
        );

        if (books.length === 0) {
            await connection.end();
            // Delete uploaded file
            await fs.unlink(req.file.path);
            return res.status(404).json({ error: 'Book not found or access denied' });
        }

        const book = books[0];

        // Delete old image if exists
        if (book.image_path) {
            try {
                await fs.unlink(book.image_path);
            } catch (error) {
                console.log('Old image file not found:', error.message);
            }
        }

        // Update book with new image path
        await connection.execute(
            'UPDATE books SET image_path = ? WHERE id = ?',
            [req.file.path, bookId]
        );

        await connection.end();

        res.json({
            message: 'Image uploaded successfully',
            image_url: `/uploads/books/${req.file.filename}`
        });

    } catch (error) {
        console.error('Upload image error:', error);
        // Clean up uploaded file on error
        if (req.file) {
            try {
                await fs.unlink(req.file.path);
            } catch (unlinkError) {
                console.error('Failed to delete uploaded file:', unlinkError);
            }
        }
        res.status(500).json({ error: 'Failed to upload image' });
    }
});

// Update book
router.put('/:id', [
    authenticateToken,
    body('title').optional().trim().isLength({ min: 1 }).withMessage('Title cannot be empty'),
    body('author').optional().trim().isLength({ min: 1 }).withMessage('Author cannot be empty'),
    body('program').optional().isIn(['BSIT', 'BSA', 'BSED', 'BSENG']).withMessage('Invalid program'),
    body('condition').optional().isIn(['excellent', 'good', 'fair']).withMessage('Invalid condition'),
    body('min_credit').optional().isInt({ min: 0 }).withMessage('Minimum credit must be a non-negative integer')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                error: 'Validation failed', 
                details: errors.array() 
            });
        }

        const bookId = req.params.id;
        const connection = await getConnection();

        // Check if user owns the book
        const [books] = await connection.execute(
            'SELECT * FROM books WHERE id = ? AND owner_id = ?',
            [bookId, req.user.id]
        );

        if (books.length === 0) {
            await connection.end();
            return res.status(404).json({ error: 'Book not found or access denied' });
        }

        // Build update query
        const updateFields = [];
        const updateValues = [];

        const allowedFields = ['title', 'author', 'isbn', 'edition', 'program', 'course_code', 'condition', 'min_credit', 'description'];
        
        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                updateFields.push(`${field} = ?`);
                updateValues.push(req.body[field]);
            }
        });

        if (updateFields.length === 0) {
            await connection.end();
            return res.status(400).json({ error: 'No fields to update' });
        }

        updateFields.push('updated_at = NOW()');
        updateValues.push(bookId);

        await connection.execute(
            `UPDATE books SET ${updateFields.join(', ')} WHERE id = ?`,
            updateValues
        );

        // Get updated book
        const [updatedBooks] = await connection.execute(`
            SELECT 
                b.*,
                CONCAT(u.firstname, ' ', u.lastname) as owner_name
            FROM books b
            JOIN users u ON b.owner_id = u.id
            WHERE b.id = ?
        `, [bookId]);

        await connection.end();

        res.json({
            message: 'Book updated successfully',
            book: updatedBooks[0]
        });

    } catch (error) {
        console.error('Update book error:', error);
        res.status(500).json({ error: 'Failed to update book' });
    }
});

// Delete book
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const bookId = req.params.id;
        const connection = await getConnection();

        // Check if user owns the book
        const [books] = await connection.execute(
            'SELECT * FROM books WHERE id = ? AND owner_id = ?',
            [bookId, req.user.id]
        );

        if (books.length === 0) {
            await connection.end();
            return res.status(404).json({ error: 'Book not found or access denied' });
        }

        const book = books[0];

        // Check if book has active transactions
        const [transactions] = await connection.execute(
            'SELECT COUNT(*) as count FROM transactions WHERE book_id = ? AND status IN ("pending", "approved", "borrowed")',
            [bookId]
        );

        if (transactions[0].count > 0) {
            await connection.end();
            return res.status(400).json({ 
                error: 'Cannot delete book with active transactions' 
            });
        }

        // Soft delete the book
        await connection.execute(
            'UPDATE books SET status = "deleted", updated_at = NOW() WHERE id = ?',
            [bookId]
        );

        await connection.end();

        // Delete image file if exists
        if (book.image_path) {
            try {
                await fs.unlink(book.image_path);
            } catch (error) {
                console.log('Image file not found:', error.message);
            }
        }

        res.json({ message: 'Book deleted successfully' });

    } catch (error) {
        console.error('Delete book error:', error);
        res.status(500).json({ error: 'Failed to delete book' });
    }
});

module.exports = router;
