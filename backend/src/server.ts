import express, { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import cors from 'cors';
import { AuthenticatedRequest, attachUserPermissions } from './middleware/authorize';
import authRoutes from './routes/auth.routes';
import badgeRoutes from './routes/badge.routes';
import userRoutes from './routes/user.routes';

const app = express();
const prisma = new PrismaClient();

app.use(express.json());
app.use(cors());

// ==========================================
// 1. GLOBAL MIDDLEWARE
// ==========================================
app.use((req, res, next) => {
  // Skip authentication for public routes
  if (req.path === '/' || 
      req.path === '/permissions' || 
      req.path.startsWith('/api-docs') ||
      req.path === '/auth/login' ||
      req.path === '/auth/refresh' ||
      req.path.startsWith('/users/create')) {
    return next();
  }
  attachUserPermissions(req as AuthenticatedRequest, res, next);
});

// ==========================================
// 2. SWAGGER CONFIG
// ==========================================
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'MuteTaxes Permission API',
      version: '1.0.0',
      description: 'Badge/Permission system with JWT authentication.\n\n**Authentication:** Use `/auth/login` to get tokens, then add `Authorization: Bearer <accessToken>` header to protected routes.',
    },
    servers: [{ url: 'http://localhost:3000' }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT access token'
        }
      }
    },
  },
  apis: ['./src/server.ts', './src/routes/*.ts'],
};

const specs = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

// ==========================================
// 3. PUBLIC ROUTES
// ==========================================
/**
 * @swagger
 * /:
 *   get:
 *     summary: API health check
 *     description: Check if the API is running
 *     responses:
 *       200:
 *         description: API is working
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 */
app.get('/', (req: Request, res: Response) => {
  res.json({ success: true, message: 'Yes, MuteTaxes Backend API is working!' });
});

/**
 * @swagger
 * /permissions:
 *   get:
 *     summary: Get all permissions
 *     description: View all available permissions in the system
 *     responses:
 *       200:
 *         description: List of permissions
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 permissions:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: number
 *                       code:
 *                         type: string
 *                       displayName:
 *                         type: string
 *                       description:
 *                         type: string
 *             example:
 *               success: true
 *               message: "Yes, permissions route is working!"
 *               permissions:
 *                 - id: 1
 *                   code: "REGISTRATIONS_CREATE"
 *                   displayName: "Create Registration"
 *                   description: "Allows the creation of new registration applications."
 *                 - id: 2
 *                   code: "REGISTRATIONS_READ"
 *                   displayName: "View Registrations"
 *                   description: "Allows viewing details of existing registrations."
 */
app.get('/permissions', async (req: Request, res: Response) => {
  const perms = await prisma.permission.findMany();
  res.json({ success: true, message: 'Yes, permissions route is working!', permissions: perms });
});

// ==========================================
// 4. PROTECTED ROUTES
// ==========================================

// Authentication routes (public)
app.use('/auth', authRoutes);

// Badge routes are now handled by the badge router
app.use('/badges', badgeRoutes);

// --- USER MANAGEMENT ---
// User routes (includes public user creation)
app.use('/users', userRoutes);

// ==========================================
// 5. START SERVER
// ==========================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📚 API Documentation available at http://localhost:${PORT}/api-docs`);
});