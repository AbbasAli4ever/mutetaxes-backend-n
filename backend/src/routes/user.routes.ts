import { Router } from 'express';
import { createUser, getUsers, updateUser, deleteUser } from '../controllers/user.controller';
import { attachUserPermissions, requirePermission, PERMISSION_KEYS } from '../middleware/authorize';

const router = Router();

/**
 * @swagger
 * /users:
 *   post:
 *     summary: Create a new user
 *     description: Creates a new user with name, email, password, role (badge), and active status. Requires USER_MANAGEMENT_CREATE permission.
 *     tags: [Users]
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
 *               - email
 *               - password
 *               - badgeId
 *             properties:
 *               name:
 *                 type: string
 *                 description: User's full name
 *                 example: "John Doe"
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User's email address
 *                 example: "john.doe@example.com"
 *               password:
 *                 type: string
 *                 format: password
 *                 description: User's password (will be encrypted)
 *                 example: "SecurePass123!"
 *               badgeId:
 *                 type: number
 *                 description: Badge ID to assign to user (role)
 *                 example: 1
 *               active:
 *                 type: boolean
 *                 description: User's active status (true = active, false = inactive)
 *                 example: true
 *                 default: true
 *     responses:
 *       201:
 *         description: User created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: number
 *                     name:
 *                       type: string
 *                     email:
 *                       type: string
 *                     active:
 *                       type: string
 *                       enum: [active, inactive]
 *                     role:
 *                       type: string
 *                     lastActive:
 *                       type: string
 *                       format: date-time
 *                       description: Timestamp of when user was created or last logged in
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized - Invalid or missing JWT token
 *       403:
 *         description: Forbidden - Missing required permission
 *       500:
 *         description: Internal server error
 */
router.post('/', attachUserPermissions, requirePermission(PERMISSION_KEYS.CREATE_USERS), createUser);

/**
 * @swagger
 * /users:
 *   get:
 *     summary: Get all users
 *     description: Retrieves all users with their id, name, email, active, role (badge display name), and lastActive timestamp. Requires USER_MANAGEMENT_READ permission.
 *     tags: [Users]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 users:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: number
 *                       name:
 *                         type: string
 *                       email:
 *                         type: string
 *                       active:
 *                         type: string
 *                         enum: [active, inactive]
 *                       role:
 *                         type: string
 *                         description: Badge display name(s)
 *                       lastActive:
 *                         type: string
 *                         format: date-time
 *                         description: Timestamp of when user last logged in or was created
 *                         nullable: true
 *       401:
 *         description: Unauthorized - Invalid or missing JWT token
 *       403:
 *         description: Forbidden - Missing required permission
 *       500:
 *         description: Internal server error
 */
router.get('/', attachUserPermissions, requirePermission(PERMISSION_KEYS.READ_USERS), getUsers);

/**
 * @swagger
 * /users/{id}:
 *   patch:
 *     summary: Update user details
 *     description: Update user's name, email, role (badge), or active. Requires USER_MANAGEMENT_UPDATE permission.
 *     tags: [Users]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: User's full name
 *                 example: "John Doe"
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User's email address
 *                 example: "john.doe@example.com"
 *               password:
 *                 type: string
 *                 format: password
 *                 description: User's new password (will be encrypted)
 *                 example: "NewSecurePass123!"
 *               badgeId:
 *                 type: number
 *                 description: Badge ID to assign to user (role)
 *                 example: 1
 *               active:
 *                 type: boolean
 *                 description: User's active status (true = active, false = inactive)
 *                 example: true
 *     responses:
 *       200:
 *         description: User updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: number
 *                     name:
 *                       type: string
 *                     email:
 *                       type: string
 *                     active:
 *                       type: string
 *                       enum: [active, inactive]
 *                     role:
 *                       type: string
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized - Invalid or missing JWT token
 *       403:
 *         description: Forbidden - Missing required permission
 *       404:
 *         description: User not found
 *       500:
 *         description: Internal server error
 */
router.patch('/:id', attachUserPermissions, requirePermission(PERMISSION_KEYS.UPDATE_USERS), updateUser);

/**
 * @swagger
 * /users/{id}:
 *   delete:
 *     summary: Delete a user
 *     description: Delete a user by ID. Requires USER_MANAGEMENT_DELETE permission.
 *     tags: [Users]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     responses:
 *       200:
 *         description: User deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid user ID
 *       401:
 *         description: Unauthorized - Invalid or missing JWT token
 *       403:
 *         description: Forbidden - Missing required permission
 *       404:
 *         description: User not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:id', attachUserPermissions, requirePermission(PERMISSION_KEYS.DELETE_USERS), deleteUser);

export default router;
