import { Router } from 'express';
import { createBadge, updateBadge, getBadges, deleteBadge } from '../controllers/badge.controller';
import { requirePermission, PERMISSION_KEYS } from '../middleware/authorize';

const router = Router();

/**
 * @swagger
 * /badges:
 *   get:
 *     summary: Get all badges
 *     description: Retrieves all badges with their permissions. Requires BADGE_CREATION_READ permission.
 *     tags: [Badges]
 *     parameters:
 *       - $ref: '#/components/parameters/UserEmailHeader'
 *     responses:
 *       200:
 *         description: List of all badges
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 count:
 *                   type: number
 *                 badges:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: number
 *                       name:
 *                         type: string
 *                       displayName:
 *                         type: string
 *                       color:
 *                         type: string
 *                       permissions:
 *                         type: array
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - insufficient permissions
 *   post:
 *     summary: Create a new badge
 *     description: Creates a new badge with unique name, display name, color, and permissions. Requires BADGE_CREATION_CREATE permission.
 *     tags: [Badges]
 *     parameters:
 *       - $ref: '#/components/parameters/UserEmailHeader'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - displayName
 *             properties:
 *               name:
 *                 type: string
 *                 description: Unique identifier for the badge
 *                 example: "content-manager"
 *               displayName:
 *                 type: string
 *                 description: Display name for the badge (can be same for multiple badges)
 *                 example: "Content Manager"
 *               color:
 *                 type: string
 *                 description: Hex color value for the badge
 *                 example: "#10B981"
 *               permissionIds:
 *                 type: array
 *                 items:
 *                   type: number
 *                 description: Array of permission IDs to assign to this badge
 *                 example: [1, 2, 3]
 *     responses:
 *       201:
 *         description: Badge created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - insufficient permissions
 */
router.post('/', requirePermission(PERMISSION_KEYS.CREATE_BADGE_CREATION), createBadge);

/**
 * @swagger
 * /badges/{id}:
 *   get:
 *     summary: Get a specific badge by ID
 *     description: Retrieves a single badge with its permissions. Requires BADGE_CREATION_READ permission.
 *     tags: [Badges]
 *     parameters:
 *       - $ref: '#/components/parameters/UserEmailHeader'
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Badge ID
 *     responses:
 *       200:
 *         description: Badge details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 badge:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: number
 *                     name:
 *                       type: string
 *                     displayName:
 *                       type: string
 *                     color:
 *                       type: string
 *                     permissions:
 *                       type: array
 *       400:
 *         description: Invalid badge ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - insufficient permissions
 *       404:
 *         description: Badge not found
 *   patch:
 *     summary: Update an existing badge
 *     description: Updates badge properties including displayName, color, or permissions. Requires BADGE_CREATION_UPDATE permission.
 *     tags: [Badges]
 *     parameters:
 *       - $ref: '#/components/parameters/UserEmailHeader'
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Badge ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               displayName:
 *                 type: string
 *                 description: New display name for the badge
 *                 example: "Senior Content Manager"
 *               color:
 *                 type: string
 *                 description: New hex color value
 *                 example: "#8B5CF6"
 *               permissionIds:
 *                 type: array
 *                 items:
 *                   type: number
 *                 description: New array of permission IDs (replaces existing permissions)
 *                 example: [1, 2, 3, 4]
 *     responses:
 *       200:
 *         description: Badge updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - insufficient permissions
 *       404:
 *         description: Badge not found
 *   delete:
 *     summary: Delete a badge
 *     description: Deletes a badge by ID. Cannot delete if badge is assigned to users. Requires BADGE_CREATION_DELETE permission.
 *     tags: [Badges]
 *     parameters:
 *       - $ref: '#/components/parameters/UserEmailHeader'
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Badge ID
 *     responses:
 *       200:
 *         description: Badge deleted successfully
 *       400:
 *         description: Invalid badge ID or badge is assigned to users
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - insufficient permissions
 *       404:
 *         description: Badge not found
 */

router.get('/', requirePermission(PERMISSION_KEYS.READ_BADGE_CREATION), getBadges);
router.get('/:id', requirePermission(PERMISSION_KEYS.READ_BADGE_CREATION), getBadges);
router.patch('/:id', requirePermission(PERMISSION_KEYS.UPDATE_BADGE_CREATION), updateBadge);
router.delete('/:id', requirePermission(PERMISSION_KEYS.DELETE_BADGE_CREATION), deleteBadge);

export default router;
