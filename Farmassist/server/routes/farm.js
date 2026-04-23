import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { getFarmByUserId, createFarm, updateFarm, deleteFarm, getFarmHistory } from '../utils/db.js';

const router = express.Router();

router.use(authenticateToken);

// Comment 8: Validate required fields in farm data
// Supports both legacy single-crop format and new multi-crop format
function validateFarmData(data, isCreation = false) {
  if (isCreation) {
    const required = ['area', 'unit', 'region', 'soil', 'irrigation'];
    const missing = required.filter(f => !data[f]);
    if (missing.length > 0) {
      return { valid: false, error: `Missing required fields: ${missing.join(', ')}` };
    }
  }

  // Validate crops array if present
  if (data.crops && Array.isArray(data.crops)) {
    for (const crop of data.crops) {
      if (!crop.cropKey || !crop.area || !crop.unit || !crop.plantedDate) {
        return { valid: false, error: 'Each crop must have cropKey, area, unit, and plantedDate' };
      }
    }
  }

  return { valid: true };
}

router.get('/', async (req, res) => {
  try {
    const farm = await getFarmByUserId(req.user.userId);
    res.json({ farm: farm ? farm.data : null });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

router.post('/', async (req, res) => {
  try {
    const validation = validateFarmData(req.body, true);
    if (!validation.valid) return res.status(400).json({ error: validation.error });
    const created = await createFarm(req.user.userId, req.body);
    res.json({ farm: created.data });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

router.put('/', async (req, res) => {
  try {
    const validation = validateFarmData(req.body, false);
    if (!validation.valid) return res.status(400).json({ error: validation.error });
    const updated = await updateFarm(req.user.userId, req.body);
    res.json({ farm: updated.data });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

router.delete('/', async (req, res) => {
  try {
    await deleteFarm(req.user.userId);
    res.json({ success: true });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

router.get('/history', async (req, res) => {
  try {
    const history = await getFarmHistory(req.user.userId);
    res.json({ history });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

export default router;
