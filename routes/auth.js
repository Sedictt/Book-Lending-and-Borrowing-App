// PLV BookSwap - Authentication Routes
const express = require('express');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const { body, validationResult } = require('express-validator');
const mysql = require('mysql2/promise');

const { 
    authenticateToken, 
    validatePLVEmail, 
    authRateLimit, 
    generateToken, 
    generateOTP,
    checkPasswordStrength,
    sanitizeUser
} = require('../middleware/auth');

const { getConnection } = require('../config/database');

const router = express.Router();

// Email transporter setup
const createEmailTransporter = () => {
    return nodemailer.createTransporter({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT,
        secure: false,
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD
        }
    });
};

// Send OTP email
const sendOTPEmail = async (email, otp, name) => {
    const transporter = createEmailTransporter();
    
    const mailOptions = {
        from: `"PLV BookSwap" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'PLV BookSwap - Email Verification',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
                    <h1 style="color: white; margin: 0;">PLV BookSwap</h1>
                </div>
                <div style="padding: 30px; background: #f8f9fa;">
                    <h2 style="color: #333;">Welcome to PLV BookSwap, ${name}!</h2>
                    <p style="color: #666; font-size: 16px;">
                        Thank you for joining our book exchange community. To complete your registration, 
                        please verify your email address using the code below:
                    </p>
                    <div style="text-align: center; margin: 30px 0;">
                        <div style="background: #667eea; color: white; font-size: 32px; font-weight: bold; 
                                    padding: 20px; border-radius: 10px; display: inline-block; letter-spacing: 5px;">
                            ${otp}
                        </div>
                    </div>
                    <p style="color: #666; font-size: 14px;">
                        This code will expire in 10 minutes. If you didn't create an account with PLV BookSwap, 
                        please ignore this email.
                    </p>
                    <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
                        <p style="color: #999; font-size: 12px; text-align: center;">
                            PLV BookSwap - Connecting PLV Students Through Books
                        </p>
                    </div>
                </div>
            </div>
        `
    };

    await transporter.sendMail(mailOptions);
};

// Register new user
router.post('/register', [
    authRateLimit(3, 15 * 60 * 1000), // 3 attempts per 15 minutes
    validatePLVEmail,
    checkPasswordStrength,
    body('firstname').trim().isLength({ min: 2 }).withMessage('First name must be at least 2 characters'),
    body('lastname').trim().isLength({ min: 2 }).withMessage('Last name must be at least 2 characters'),
    body('student_id').matches(/^\d{4}-\d{5}$/).withMessage('Student ID must be in format YYYY-NNNNN'),
    body('program').isIn(['BSIT', 'BSA', 'BSED', 'BSENG']).withMessage('Invalid program selected')
], async (req, res) => {
    try {
        // Check validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                error: 'Validation failed', 
                details: errors.array() 
            });
        }

        const { firstname, lastname, email, student_id, program, password } = req.body;
        const connection = await getConnection();

        // Check if user already exists
        const [existingUsers] = await connection.execute(
            'SELECT id, email_verified FROM users WHERE email = ? OR student_id = ?',
            [email, student_id]
        );

        if (existingUsers.length > 0) {
            const existingUser = existingUsers[0];
            if (existingUser.email_verified) {
                return res.status(400).json({ error: 'User already exists and is verified' });
            } else {
                // User exists but not verified, update their info and resend OTP
                const hashedPassword = await bcrypt.hash(password, 12);
                const otp = generateOTP();
                const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

                await connection.execute(
                    `UPDATE users SET 
                     firstname = ?, lastname = ?, password = ?, program = ?, 
                     otp = ?, otp_expires = ?, updated_at = NOW()
                     WHERE email = ?`,
                    [firstname, lastname, hashedPassword, program, otp, otpExpires, email]
                );

                await sendOTPEmail(email, otp, firstname);
                await connection.end();

                return res.json({ 
                    message: 'Registration updated. Please check your email for verification code.' 
                });
            }
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Generate OTP
        const otp = generateOTP();
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        // Insert new user
        const [result] = await connection.execute(
            `INSERT INTO users (firstname, lastname, email, student_id, program, password, otp, otp_expires, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
            [firstname, lastname, email, student_id, program, hashedPassword, otp, otpExpires]
        );

        // Send OTP email
        await sendOTPEmail(email, otp, firstname);
        await connection.end();

        res.status(201).json({ 
            message: 'Registration successful. Please check your email for verification code.',
            userId: result.insertId
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

// Verify OTP
router.post('/verify-otp', [
    authRateLimit(5, 15 * 60 * 1000),
    body('email').isEmail().withMessage('Valid email required'),
    body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                error: 'Validation failed', 
                details: errors.array() 
            });
        }

        const { email, otp } = req.body;
        const connection = await getConnection();

        // Find user with matching email and OTP
        const [users] = await connection.execute(
            'SELECT * FROM users WHERE email = ? AND otp = ? AND otp_expires > NOW()',
            [email, otp]
        );

        if (users.length === 0) {
            await connection.end();
            return res.status(400).json({ error: 'Invalid or expired OTP' });
        }

        const user = users[0];

        // Mark user as verified and clear OTP
        await connection.execute(
            'UPDATE users SET email_verified = TRUE, otp = NULL, otp_expires = NULL WHERE id = ?',
            [user.id]
        );

        await connection.end();

        // Generate JWT token
        const token = generateToken({ 
            id: user.id, 
            email: user.email,
            firstname: user.firstname,
            lastname: user.lastname
        });

        res.json({
            message: 'Email verified successfully',
            token,
            user: sanitizeUser(user)
        });

    } catch (error) {
        console.error('OTP verification error:', error);
        res.status(500).json({ error: 'OTP verification failed' });
    }
});

// Resend OTP
router.post('/resend-otp', [
    authRateLimit(3, 5 * 60 * 1000), // 3 attempts per 5 minutes
    body('email').isEmail().withMessage('Valid email required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                error: 'Validation failed', 
                details: errors.array() 
            });
        }

        const { email } = req.body;
        const connection = await getConnection();

        // Find unverified user
        const [users] = await connection.execute(
            'SELECT * FROM users WHERE email = ? AND email_verified = FALSE',
            [email]
        );

        if (users.length === 0) {
            await connection.end();
            return res.status(400).json({ error: 'User not found or already verified' });
        }

        const user = users[0];
        const otp = generateOTP();
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

        // Update OTP
        await connection.execute(
            'UPDATE users SET otp = ?, otp_expires = ? WHERE id = ?',
            [otp, otpExpires, user.id]
        );

        // Send new OTP
        await sendOTPEmail(email, otp, user.firstname);
        await connection.end();

        res.json({ message: 'New verification code sent' });

    } catch (error) {
        console.error('Resend OTP error:', error);
        res.status(500).json({ error: 'Failed to resend OTP' });
    }
});

// Login
router.post('/login', [
    authRateLimit(5, 15 * 60 * 1000),
    body('email').isEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                error: 'Validation failed', 
                details: errors.array() 
            });
        }

        const { email, password } = req.body;
        const connection = await getConnection();

        // Find user
        const [users] = await connection.execute(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            await connection.end();
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const user = users[0];

        // Check if email is verified
        if (!user.email_verified) {
            await connection.end();
            return res.status(401).json({ 
                error: 'Email not verified. Please check your email for verification code.' 
            });
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            await connection.end();
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // Update last login
        await connection.execute(
            'UPDATE users SET last_login = NOW() WHERE id = ?',
            [user.id]
        );

        await connection.end();

        // Generate JWT token
        const token = generateToken({ 
            id: user.id, 
            email: user.email,
            firstname: user.firstname,
            lastname: user.lastname
        });

        res.json({
            message: 'Login successful',
            token,
            user: sanitizeUser(user)
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Verify token
router.get('/verify', authenticateToken, async (req, res) => {
    try {
        const connection = await getConnection();
        
        // Get fresh user data
        const [users] = await connection.execute(
            'SELECT * FROM users WHERE id = ?',
            [req.user.id]
        );

        await connection.end();

        if (users.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({
            valid: true,
            user: sanitizeUser(users[0])
        });

    } catch (error) {
        console.error('Token verification error:', error);
        res.status(500).json({ error: 'Token verification failed' });
    }
});

// Forgot password (future implementation)
router.post('/forgot-password', (req, res) => {
    res.status(501).json({ error: 'Forgot password feature coming soon' });
});

// Reset password (future implementation)
router.post('/reset-password', (req, res) => {
    res.status(501).json({ error: 'Reset password feature coming soon' });
});

module.exports = router;
