import { Router } from 'express';
import { getUserBadgePermissions } from '../controllers/badge.controller';
import { requirePermission, PERMISSION_KEYS } from '../middleware/authorize';

const router = Router();

// GET /badges/:id/permissions
console.log('=== REGISTERING /:id/permissions ROUTE ===');
router.get('/:id/permissions', (req, res, next) => {
  console.log('HIT /:id/permissions route!');
  next();
}, requirePermission(PERMISSION_KEYS.UPDATE_BADGE_CREATION), getUserBadgePermissions);

// Also test with simpler path
router.get('/:id/perms', (req, res) => {
  res.json({ test: "perms route works", id: req.params.id });
});

export default router;
