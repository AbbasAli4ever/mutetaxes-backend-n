import { Router } from 'express';
import { createBadge, updateBadge, getBadges, deleteBadge, getUserBadgePermissions } from '../controllers/badge.controller';
import { requirePermission, PERMISSION_KEYS } from '../middleware/authorize';

const router = Router();

/**
 * @swagger
 * /badges:
 *   get:
 *     summary: Get all badges
 *     description: Retrieves all badges with their permissions. Requires BADGE_CREATION_READ permission.
 *     tags: [Badges]
 *     security:
 *       - BearerAuth: []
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
 *     security:
 *       - BearerAuth: []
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
 *     security:
 *       - BearerAuth: []
 *     parameters:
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
 *     security:
 *       - BearerAuth: []
 *     parameters:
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
 *     security:
 *       - BearerAuth: []
 *     parameters:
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

/**
 * @swagger
 * /badges/{id}/permissions:
 *   get:
 *     summary: Get badge permissions status
 *     description: Returns all available permissions in the system with boolean flags indicating which ones the specified badge has. Requires UPDATE_BADGE_CREATION permission. The JWT token is validated to ensure the requesting user has proper authorization, but the response shows the permissions of the badge specified by the ID parameter.
 *     tags: [Badges]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Badge ID to retrieve permissions for
 *     responses:
 *       200:
 *         description: Badge permissions status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 badgeId:
 *                   type: number
 *                   example: 1
 *                 badgeName:
 *                   type: string
 *                   example: "admin"
 *                 badgeDisplayName:
 *                   type: string
 *                   example: "Admin"
 *                 permissions:
 *                   type: object
 *                   description: Object with permission codes as keys and boolean values indicating if the badge has them
 *                   example:
 *                     REGISTRATIONS_READ: true
 *                     REGISTRATIONS_CREATE: true
 *                     BADGE_CREATION_READ: true
 *                     BADGE_CREATION_UPDATE: true
 *                     USER_MANAGEMENT_READ: false
 *       400:
 *         description: Invalid badge ID
 *       401:
 *         description: Unauthorized - missing or invalid JWT token
 *       403:
 *         description: Forbidden - insufficient permissions (UPDATE_BADGE_CREATION required)
 *       404:
 *         description: Badge not found
 *       500:
 *         description: Internal server error
 */
router.get('/:id/permissions', requirePermission(PERMISSION_KEYS.UPDATE_BADGE_CREATION), getUserBadgePermissions);

export default router;
