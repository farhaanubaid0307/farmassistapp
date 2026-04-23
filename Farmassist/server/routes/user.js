import express from 'express';
import bcrypt from 'bcryptjs';
import { authenticateToken } from '../middleware/auth.js';
import { getUserById, updateUser, getExpensesByUserId, createExpense, deleteExpense } from '../utils/db.js';

const router = express.Router();
router.use(authenticateToken);

router.get('/profile', async (req, res) => {
  try {
    const u = await getUserById(req.user.userId);
    if (!u) return res.status(404).json({ error: 'User not found' });
    const { passwordHash, ...user } = u;
    res.json({ user });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

router.put('/profile', async (req, res) => {
  try {
    const updated = await updateUser(req.user.userId, req.body);
    const { passwordHash, ...user } = updated;
    res.json({ user });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

// Comment 6: Implement password change with bcrypt verification
router.put('/password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 4) {
      return res.status(400).json({ error: 'Invalid password' });
    }
    const user = await getUserById(req.user.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const ok = bcrypt.compareSync(currentPassword, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid current password' });
    const newHash = bcrypt.hashSync(newPassword, 8);
    await updateUser(req.user.userId, { passwordHash: newHash });
    res.json({ success: true });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

// Expenses
router.get('/expenses', async (req, res) => {
  try {
    const list = await getExpensesByUserId(req.user.userId);
    res.json({ expenses: list });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

router.post('/expenses', async (req, res) => {
  try {
    const rec = await createExpense(req.user.userId, req.body);
    res.json({ expense: rec });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

router.delete('/expenses/:id', async (req, res) => {
  try {
    await deleteExpense(req.user.userId, req.params.id);
    res.json({ success: true });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

export default router;

