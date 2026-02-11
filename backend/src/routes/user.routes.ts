import { Router } from 'express';
import { createUser } from '../controllers/user.controller';

const router = Router();

/**
 * @swagger
 * /users/create:
 *   post:
 *     summary: Create a new user and assign a badge
 *     description: Creates a new user with email, password, name, and assigns a badge. This is a public endpoint (no authentication required).
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - name
 *               - badgeId
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User's email address (must be unique)
 *                 example: "john.doe@example.com"
 *               password:
 *                 type: string
 *                 description: User's password (stored as plain text for demo - hash in production!)
 *                 example: "securePassword123"
 *               name:
 *                 type: string
 *                 description: User's full name
 *                 example: "John Doe"
 *               badgeId:
 *                 type: number
 *                 description: ID of the badge to assign to this user
 *                 example: 1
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
 *                     email:
 *                       type: string
 *                     name:
 *                       type: string
 *                     badges:
 *                       type: array
 *                       items:
 *                         type: object
 *       400:
 *         description: Validation error or user already exists
 *       500:
 *         description: Internal server error
 */
router.post('/create', createUser);

export default router;
