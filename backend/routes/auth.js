const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../db/knex');
const { auth } = require('../middleware/auth');
const { logActivity } = require('../middleware/logger');
const { sendEmail } = require('../utils/email');

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, phone, department } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: 'Name, email, and password are required' });

    if (password.length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters' });

    // Sanitise role — never allow self-assigning admin
    const allowedRoles = ['procurement_officer', 'manager', 'vendor'];
    const safeRole = allowedRoles.includes(role) ? role : 'procurement_officer';

    const existing = await db('users').where({ email: email.toLowerCase() }).first();
    if (existing) return res.status(409).json({ message: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 12);
    const [user] = await db('users')
      .insert({ name, email: email.toLowerCase(), password: hashed, role: safeRole, phone, department })
      .returning('*');

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
    const { password: _, ...safeUser } = user;

    await logActivity({ userId: user.id, action: 'Registered', entityType: 'user', entityId: user.id, req });
    res.status(201).json({ user: safeUser, token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: 'Email and password are required' });

    const user = await db('users').where({ email: email.toLowerCase() }).first();
    // Always run bcrypt to prevent timing attacks
    const dummyHash = '$2a$12$invalidhashtopreventtimingattacks000000000000000000000';
    const valid = user
      ? await bcrypt.compare(password, user.password)
      : await bcrypt.compare(password, dummyHash);

    if (!user || !valid)
      return res.status(401).json({ message: 'Invalid email or password' });
    if (!user.is_active)
      return res.status(403).json({ message: 'Account is deactivated. Contact admin.' });

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
    const { password: _, ...safeUser } = user;

    await logActivity({ userId: user.id, action: 'Logged in', entityType: 'user', entityId: user.id, req });
    res.json({ user: safeUser, token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  const { password, reset_token, reset_token_expires, ...safeUser } = req.user;
  res.json(safeUser);
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });

    // Always return same message to prevent email enumeration
    const user = await db('users').where({ email: email.toLowerCase() }).first();
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
      await db('users').where({ id: user.id }).update({ reset_token: token, reset_token_expires: expires });

      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${token}`;
      try {
        await sendEmail({
          to: email,
          subject: 'VendorBridge — Password Reset',
          html: `
            <p>Hello ${user.name},</p>
            <p>Click the link below to reset your password. This link expires in <strong>1 hour</strong>.</p>
            <p><a href="${resetUrl}">${resetUrl}</a></p>
            <p>If you did not request this, please ignore this email.</p>
          `,
        });
      } catch (emailErr) {
        console.error('Email send failed:', emailErr.message);
      }
    }
    res.json({ message: 'If that email exists, a reset link has been sent.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password)
      return res.status(400).json({ message: 'Token and new password are required' });
    if (password.length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const user = await db('users')
      .where({ reset_token: token })
      .andWhere('reset_token_expires', '>', new Date())
      .first();
    if (!user) return res.status(400).json({ message: 'Invalid or expired reset link' });

    const hashed = await bcrypt.hash(password, 12);
    await db('users').where({ id: user.id }).update({
      password: hashed,
      reset_token: null,
      reset_token_expires: null,
    });

    res.json({ message: 'Password reset successfully. You can now log in.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/auth/change-password
router.put('/change-password', auth, async (req, res) => {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password)
      return res.status(400).json({ message: 'Both current and new password are required' });
    if (new_password.length < 6)
      return res.status(400).json({ message: 'New password must be at least 6 characters' });

    const valid = await bcrypt.compare(current_password, req.user.password);
    if (!valid) return res.status(400).json({ message: 'Current password is incorrect' });

    const hashed = await bcrypt.hash(new_password, 12);
    await db('users').where({ id: req.user.id }).update({ password: hashed });

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
