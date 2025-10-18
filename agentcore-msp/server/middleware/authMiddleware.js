// Advanced Authentication & Authorization Middleware
// RBAC, MFA, and JWT-based security for MGI Platform

const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class AuthMiddleware {
    constructor() {
        this.jwtSecret = process.env.JWT_SECRET || 'mgi-platform-secret-key';
        this.jwtExpiry = process.env.JWT_EXPIRY || '24h';
        this.mfaRequired = process.env.MFA_REQUIRED === 'true';
        
        // Initialize user database
        this.initializeDatabase();
        
        // Setup rate limiting
        this.setupRateLimiting();
        
        // Define roles and permissions
        this.defineRoles();
        
        console.log('🔐 Authentication middleware initialized');
    }
    
    initializeDatabase() {
        this.db = new sqlite3.Database(
            path.join(__dirname, '../data/auth.db'),
            (err) => {
                if (err) {
                    console.error('Auth database error:', err);
                } else {
                    console.log('🗄️ Auth database connected');
                }
            }
        );
        
        // Create tables
        this.db.serialize(() => {
            // Users table
            this.db.run(`
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    role TEXT NOT NULL DEFAULT 'viewer',
                    mfa_secret TEXT,
                    mfa_enabled BOOLEAN DEFAULT FALSE,
                    last_login TIMESTAMP,
                    failed_attempts INTEGER DEFAULT 0,
                    locked_until TIMESTAMP,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
            
            // Sessions table
            this.db.run(`
                CREATE TABLE IF NOT EXISTS sessions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    token_hash TEXT NOT NULL,
                    expires_at TIMESTAMP NOT NULL,
                    ip_address TEXT,
                    user_agent TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users (id)
                )
            `);
            
            // Audit log table
            this.db.run(`
                CREATE TABLE IF NOT EXISTS audit_log (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER,
                    action TEXT NOT NULL,
                    resource TEXT,
                    ip_address TEXT,
                    user_agent TEXT,
                    success BOOLEAN DEFAULT TRUE,
                    details TEXT,
                    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users (id)
                )
            `);
            
            // Create default admin user if not exists
            this.createDefaultUsers();
        });
    }
    
    async createDefaultUsers() {
        const adminExists = await this.getUserByUsername('admin');
        if (!adminExists) {
            const adminPassword = await bcrypt.hash('admin123', 12);
            
            this.db.run(`
                INSERT INTO users (username, email, password_hash, role)
                VALUES (?, ?, ?, ?)
            `, ['admin', 'admin@mgiplatform.com', adminPassword, 'admin']);
            
            console.log('👤 Default admin user created (admin/admin123)');
        }
        
        // Create demo users
        const demoUsers = [
            { username: 'manager', email: 'manager@mgiplatform.com', role: 'manager' },
            { username: 'analyst', email: 'analyst@mgiplatform.com', role: 'analyst' },
            { username: 'viewer', email: 'viewer@mgiplatform.com', role: 'viewer' }
        ];
        
        for (const user of demoUsers) {
            const exists = await this.getUserByUsername(user.username);
            if (!exists) {
                const password = await bcrypt.hash('demo123', 12);
                this.db.run(`
                    INSERT INTO users (username, email, password_hash, role)
                    VALUES (?, ?, ?, ?)
                `, [user.username, user.email, password, user.role]);
            }
        }
    }
    
    defineRoles() {
        this.roles = {
            admin: {
                name: 'Administrator',
                permissions: [
                    'read:all', 'write:all', 'delete:all',
                    'manage:users', 'manage:system', 'manage:reports',
                    'access:analytics', 'access:alerts', 'access:integrations'
                ]
            },
            manager: {
                name: 'Manager',
                permissions: [
                    'read:all', 'write:reports', 'write:clients',
                    'access:analytics', 'access:alerts', 'manage:reports'
                ]
            },
            analyst: {
                name: 'Analyst',
                permissions: [
                    'read:all', 'write:reports',
                    'access:analytics', 'access:alerts'
                ]
            },
            viewer: {
                name: 'Viewer',
                permissions: [
                    'read:dashboard', 'read:reports',
                    'access:analytics'
                ]
            }
        };
    }
    
    setupRateLimiting() {
        // Login rate limiting
        this.loginLimiter = rateLimit({
            windowMs: 15 * 60 * 1000, // 15 minutes
            max: 5, // 5 attempts per window
            message: {
                error: 'Too many login attempts, please try again later',
                retryAfter: 15 * 60
            },
            standardHeaders: true,
            legacyHeaders: false
        });
        
        // API rate limiting
        this.apiLimiter = rateLimit({
            windowMs: 15 * 60 * 1000, // 15 minutes
            max: 1000, // 1000 requests per window
            message: {
                error: 'Too many API requests, please try again later'
            }
        });
        
        // Slow down repeated requests
        this.speedLimiter = slowDown({
            windowMs: 15 * 60 * 1000, // 15 minutes
            delayAfter: 100, // allow 100 requests per windowMs without delay
            delayMs: 500 // add 500ms delay per request after delayAfter
        });
    }
    
    // Authentication methods
    async login(username, password, mfaToken = null, req = {}) {
        try {
            const user = await this.getUserByUsername(username);
            if (!user) {
                await this.logAudit(null, 'login_failed', 'authentication', req.ip, req.get('User-Agent'), false, 'User not found');
                return { success: false, error: 'Invalid credentials' };
            }
            
            // Check if account is locked
            if (user.locked_until && new Date(user.locked_until) > new Date()) {
                await this.logAudit(user.id, 'login_blocked', 'authentication', req.ip, req.get('User-Agent'), false, 'Account locked');
                return { success: false, error: 'Account temporarily locked' };
            }
            
            // Verify password
            const passwordValid = await bcrypt.compare(password, user.password_hash);
            if (!passwordValid) {
                await this.incrementFailedAttempts(user.id);
                await this.logAudit(user.id, 'login_failed', 'authentication', req.ip, req.get('User-Agent'), false, 'Invalid password');
                return { success: false, error: 'Invalid credentials' };
            }
            
            // Check MFA if enabled
            if (user.mfa_enabled) {
                if (!mfaToken) {
                    return { success: false, error: 'MFA token required', requiresMFA: true };
                }
                
                const mfaValid = speakeasy.totp.verify({
                    secret: user.mfa_secret,
                    encoding: 'base32',
                    token: mfaToken,
                    window: 2
                });
                
                if (!mfaValid) {
                    await this.logAudit(user.id, 'mfa_failed', 'authentication', req.ip, req.get('User-Agent'), false, 'Invalid MFA token');
                    return { success: false, error: 'Invalid MFA token' };
                }
            }
            
            // Generate JWT token
            const token = jwt.sign(
                { 
                    userId: user.id, 
                    username: user.username, 
                    role: user.role,
                    permissions: this.roles[user.role]?.permissions || []
                },
                this.jwtSecret,
                { expiresIn: this.jwtExpiry }
            );
            
            // Save session
            await this.saveSession(user.id, token, req.ip, req.get('User-Agent'));
            
            // Reset failed attempts and update last login
            await this.resetFailedAttempts(user.id);
            
            await this.logAudit(user.id, 'login_success', 'authentication', req.ip, req.get('User-Agent'), true);
            
            return {
                success: true,
                token,
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    role: user.role,
                    permissions: this.roles[user.role]?.permissions || [],
                    mfaEnabled: user.mfa_enabled
                }
            };
            
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, error: 'Authentication failed' };
        }
    }
    
    // JWT verification middleware
    verifyToken(req, res, next) {
        const authHeader = req.headers.authorization;
        const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
        
        if (!token) {
            return res.status(401).json({ error: 'Access token required' });
        }
        
        jwt.verify(token, this.jwtSecret, async (err, decoded) => {
            if (err) {
                await this.logAudit(null, 'token_invalid', 'authentication', req.ip, req.get('User-Agent'), false, err.message);
                return res.status(403).json({ error: 'Invalid or expired token' });
            }
            
            // Check if session exists
            const sessionValid = await this.validateSession(decoded.userId, token);
            if (!sessionValid) {
                return res.status(403).json({ error: 'Session expired' });
            }
            
            req.user = decoded;
            next();
        });
    }
    
    // Permission-based authorization
    requirePermission(permission) {
        return (req, res, next) => {
            if (!req.user) {
                return res.status(401).json({ error: 'Authentication required' });
            }
            
            const userPermissions = req.user.permissions || [];
            const hasPermission = userPermissions.includes(permission) || userPermissions.includes('*');
            
            if (!hasPermission) {
                this.logAudit(req.user.userId, 'access_denied', permission, req.ip, req.get('User-Agent'), false, `Missing permission: ${permission}`);
                return res.status(403).json({ error: 'Insufficient permissions' });
            }
            
            next();
        };
    }
    
    // Role-based authorization
    requireRole(roles) {
        const roleArray = Array.isArray(roles) ? roles : [roles];
        
        return (req, res, next) => {
            if (!req.user) {
                return res.status(401).json({ error: 'Authentication required' });
            }
            
            if (!roleArray.includes(req.user.role)) {
                this.logAudit(req.user.userId, 'access_denied', 'role_check', req.ip, req.get('User-Agent'), false, `Required roles: ${roleArray.join(', ')}`);
                return res.status(403).json({ error: 'Insufficient role privileges' });
            }
            
            next();
        };
    }
    
    // MFA setup
    async setupMFA(userId) {
        const user = await this.getUserById(userId);
        if (!user) {
            throw new Error('User not found');
        }
        
        const secret = speakeasy.generateSecret({
            name: `MGI Platform (${user.username})`,
            issuer: 'MGI Platform'
        });
        
        // Save secret to database
        await new Promise((resolve, reject) => {
            this.db.run(
                'UPDATE users SET mfa_secret = ? WHERE id = ?',
                [secret.base32, userId],
                (err) => err ? reject(err) : resolve()
            );
        });
        
        // Generate QR code
        const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);
        
        return {
            secret: secret.base32,
            qrCode: qrCodeUrl,
            manualEntryKey: secret.base32
        };
    }
    
    async enableMFA(userId, token) {
        const user = await this.getUserById(userId);
        if (!user || !user.mfa_secret) {
            throw new Error('MFA not set up');
        }
        
        const verified = speakeasy.totp.verify({
            secret: user.mfa_secret,
            encoding: 'base32',
            token,
            window: 2
        });
        
        if (!verified) {
            throw new Error('Invalid MFA token');
        }
        
        await new Promise((resolve, reject) => {
            this.db.run(
                'UPDATE users SET mfa_enabled = TRUE WHERE id = ?',
                [userId],
                (err) => err ? reject(err) : resolve()
            );
        });
        
        await this.logAudit(userId, 'mfa_enabled', 'security');
        return true;
    }
    
    // Helper methods
    async getUserByUsername(username) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM users WHERE username = ?',
                [username],
                (err, row) => err ? reject(err) : resolve(row)
            );
        });
    }
    
    async getUserById(id) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM users WHERE id = ?',
                [id],
                (err, row) => err ? reject(err) : resolve(row)
            );
        });
    }
    
    async saveSession(userId, token, ipAddress, userAgent) {
        const tokenHash = jwt.decode(token);
        const expiresAt = new Date(tokenHash.exp * 1000);
        
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT INTO sessions (user_id, token_hash, expires_at, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)',
                [userId, token, expiresAt, ipAddress, userAgent],
                (err) => err ? reject(err) : resolve()
            );
        });
    }
    
    async validateSession(userId, token) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM sessions WHERE user_id = ? AND token_hash = ? AND expires_at > CURRENT_TIMESTAMP',
                [userId, token],
                (err, row) => err ? reject(err) : resolve(!!row)
            );
        });
    }
    
    async incrementFailedAttempts(userId) {
        return new Promise((resolve, reject) => {
            this.db.run(`
                UPDATE users 
                SET failed_attempts = failed_attempts + 1,
                    locked_until = CASE 
                        WHEN failed_attempts >= 4 THEN datetime('now', '+30 minutes')
                        ELSE locked_until
                    END
                WHERE id = ?
            `, [userId], (err) => err ? reject(err) : resolve());
        });
    }
    
    async resetFailedAttempts(userId) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'UPDATE users SET failed_attempts = 0, locked_until = NULL, last_login = CURRENT_TIMESTAMP WHERE id = ?',
                [userId],
                (err) => err ? reject(err) : resolve()
            );
        });
    }
    
    async logAudit(userId, action, resource, ipAddress, userAgent, success = true, details = null) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT INTO audit_log (user_id, action, resource, ip_address, user_agent, success, details) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [userId, action, resource, ipAddress, userAgent, success, details],
                (err) => err ? reject(err) : resolve()
            );
        });
    }
    
    // Cleanup expired sessions
    async cleanupSessions() {
        return new Promise((resolve, reject) => {
            this.db.run(
                'DELETE FROM sessions WHERE expires_at < CURRENT_TIMESTAMP',
                (err) => err ? reject(err) : resolve()
            );
        });
    }
    
    // Get audit logs
    async getAuditLogs(limit = 100, userId = null) {
        return new Promise((resolve, reject) => {
            const query = userId ? 
                'SELECT * FROM audit_log WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?' :
                'SELECT * FROM audit_log ORDER BY timestamp DESC LIMIT ?';
            const params = userId ? [userId, limit] : [limit];
            
            this.db.all(query, params, (err, rows) => err ? reject(err) : resolve(rows));
        });
    }
}

module.exports = AuthMiddleware;
