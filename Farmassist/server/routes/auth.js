import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getUserByEmail, createUser } from '../utils/db.js';
import { verifyToken } from '../middleware/auth.js';

/**
 * Backend auth routes - Currently dormant as frontend uses local storage auth
 * These routes remain functional for future online sync features
 * See src/hooks/useAuth.js for active local authentication
 */

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_changeme';

router.post('/register', async (req, res) => {
  console.log('[Auth API] /register called - Note: Frontend uses local auth by default');
  try {
    const { email, password, displayName } = req.body;
    if (!email || !password || password.length < 4) return res.status(400).json({ error: 'Invalid input' });
    const existing = await getUserByEmail(email);
    if (existing) return res.status(400).json({ error: 'User exists' });
    const hash = bcrypt.hashSync(password, 8);
    const user = await createUser({ email, passwordHash: hash, displayName });
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, email: user.email, displayName: user.displayName } });
  } catch (err) {
    console.error(err); res.status(500).json({ error: 'Server error' });
  }
});

router.post('/login', async (req, res) => {
  console.log('[Auth API] /login called - Note: Frontend uses local auth by default');
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Invalid input' });
    const user = await getUserByEmail(email);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = bcrypt.compareSync(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, email: user.email, displayName: user.displayName } });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

router.post('/guest', async (req, res) => {
  console.log('[Auth API] /guest called - Note: Frontend uses local auth by default');
  try {
    // create a temporary guest token payload (no persisted user)
    const guestId = `guest_${Date.now()}`;
    const guestEmail = `${guestId}@guest`;
    const token = jwt.sign({ userId: guestId, email: guestEmail }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: guestId, email: guestEmail, guest: true } });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

router.get('/verify', verifyToken, (req, res) => {
  console.log('[Auth API] /verify called - Note: Frontend uses local auth by default');
  try {
    res.json({ user: req.user });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

export default router;
