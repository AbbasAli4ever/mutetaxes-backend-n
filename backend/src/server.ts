import express, { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import cors from 'cors';
import { AuthenticatedRequest, attachUserPermissions, autoPermissionGuard } from './middleware/authorize';

const app = express();
const prisma = new PrismaClient();

app.use(express.json());
app.use(cors());

// ==========================================
// 1. GLOBAL MIDDLEWARE
// ==========================================
app.use((req, res, next) => {
  if (req.path === '/' || req.path === '/permissions' || req.path.startsWith('/api-docs')) {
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
      description: 'Test the Badge/Permission system.\n\n**Note:** Provide a valid `user-email` header to test.',
    },
    servers: [{ url: 'http://localhost:3000' }],
    components: {
      parameters: {
        UserEmailHeader: {
          in: 'header',
          name: 'user-email',
          required: true,
          schema: { type: 'string', example: 'admin@mutetaxes.com' },
        },
      },
    },
  },
  apis: ['./src/server.ts'],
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
 *                 permissions:
 *                   type: array
 *                   items:
 *                     type: object
 */
app.get('/permissions', async (req: Request, res: Response) => {
  const perms = await prisma.permission.findMany();
  res.json({ success: true, message: 'Yes, permissions route is working!', permissions: perms });
});

// ==========================================
// 4. PROTECTED ROUTES
// ==========================================

// --- REGISTRATIONS ---
/**
 * @swagger
 * /registrations:
 *   get:
 *     summary: View all registrations
 *     description: Retrieve all registrations (requires REGISTRATIONS_READ)
 *     tags: [Registrations]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       200: 
 *         description: Success - Registrations route working
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *   post:
 *     summary: Create new registration
 *     description: Create a new registration (requires REGISTRATIONS_CREATE)
 *     tags: [Registrations]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       201: 
 *         description: Created - Registration created successfully
 */
app.get('/registrations', autoPermissionGuard('REGISTRATIONS'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: 'Yes, GET /registrations route is working!' });
});
app.post('/registrations', autoPermissionGuard('REGISTRATIONS'), (req: AuthenticatedRequest, res: Response) => {
    res.status(201).json({ success: true, message: 'Yes, POST /registrations route is working!' });
});

/**
 * @swagger
 * /registrations/{id}:
 *   put:
 *     summary: Update specific registration
 *     description: Update registration by ID (requires REGISTRATIONS_UPDATE)
 *     tags: [Registrations]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Registration ID
 *     responses: 
 *       200: 
 *         description: Updated successfully
 *   delete:
 *     summary: Delete specific registration
 *     description: Delete registration by ID (requires REGISTRATIONS_DELETE)
 *     tags: [Registrations]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Registration ID
 *     responses: 
 *       200: 
 *         description: Deleted successfully
 */
app.put('/registrations/:id', autoPermissionGuard('REGISTRATIONS'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, PUT /registrations/${req.params.id} route is working!` });
});
app.delete('/registrations/:id', autoPermissionGuard('REGISTRATIONS'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, DELETE /registrations/${req.params.id} route is working!` });
});


// --- USER MANAGEMENT ---
/**
 * @swagger
 * /users:
 *   get:
 *     summary: View all users
 *     description: Retrieve all users (requires USER_MANAGEMENT_READ)
 *     tags: [User Management]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       200: 
 *         description: Success - Users route working
 *   post:
 *     summary: Create new user
 *     description: Create a new user (requires USER_MANAGEMENT_CREATE)
 *     tags: [User Management]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       201: 
 *         description: Created - User created successfully
 */
app.get('/users', autoPermissionGuard('USER_MANAGEMENT'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: 'Yes, GET /users route is working!' });
});
app.post('/users', autoPermissionGuard('USER_MANAGEMENT'), (req: AuthenticatedRequest, res: Response) => {
    res.status(201).json({ success: true, message: 'Yes, POST /users route is working!' });
});

/**
 * @swagger
 * /users/{id}:
 *   put:
 *     summary: Update specific user
 *     description: Update user by ID (requires USER_MANAGEMENT_UPDATE)
 *     tags: [User Management]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: User ID
 *     responses: 
 *       200: 
 *         description: Updated successfully
 *   delete:
 *     summary: Delete specific user
 *     description: Delete user by ID (requires USER_MANAGEMENT_DELETE)
 *     tags: [User Management]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: User ID
 *     responses: 
 *       200: 
 *         description: Deleted successfully
 */
app.put('/users/:id', autoPermissionGuard('USER_MANAGEMENT'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, PUT /users/${req.params.id} route is working!` });
});
app.delete('/users/:id', autoPermissionGuard('USER_MANAGEMENT'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, DELETE /users/${req.params.id} route is working!` });
});


// --- PAYMENTS ---
/**
 * @swagger
 * /payments:
 *   get:
 *     summary: View all payments
 *     description: Retrieve all payments (requires PAYMENTS_READ)
 *     tags: [Payments]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       200: 
 *         description: Success - Payments route working
 *   post:
 *     summary: Create new payment
 *     description: Create a new payment (requires PAYMENTS_CREATE)
 *     tags: [Payments]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       201: 
 *         description: Created - Payment created successfully
 */
app.get('/payments', autoPermissionGuard('PAYMENTS'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: 'Yes, GET /payments route is working!' });
});
app.post('/payments', autoPermissionGuard('PAYMENTS'), (req: AuthenticatedRequest, res: Response) => {
    res.status(201).json({ success: true, message: 'Yes, POST /payments route is working!' });
});

/**
 * @swagger
 * /payments/{id}:
 *   put:
 *     summary: Update specific payment
 *     description: Update payment by ID (requires PAYMENTS_UPDATE)
 *     tags: [Payments]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Payment ID
 *     responses: 
 *       200: 
 *         description: Updated successfully
 *   delete:
 *     summary: Delete specific payment
 *     description: Delete payment by ID (requires PAYMENTS_DELETE)
 *     tags: [Payments]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Payment ID
 *     responses: 
 *       200: 
 *         description: Deleted successfully
 */
app.put('/payments/:id', autoPermissionGuard('PAYMENTS'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, PUT /payments/${req.params.id} route is working!` });
});
app.delete('/payments/:id', autoPermissionGuard('PAYMENTS'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, DELETE /payments/${req.params.id} route is working!` });
});


// --- COMPLIANCE ---
/**
 * @swagger
 * /compliance:
 *   get:
 *     summary: View all compliance records
 *     description: Retrieve all compliance records (requires COMPLIANCE_READ)
 *     tags: [Compliance]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       200: 
 *         description: Success - Compliance route working
 *   post:
 *     summary: Create new compliance record
 *     description: Create a new compliance record (requires COMPLIANCE_CREATE)
 *     tags: [Compliance]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       201: 
 *         description: Created - Compliance record created successfully
 */
app.get('/compliance', autoPermissionGuard('COMPLIANCE'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: 'Yes, GET /compliance route is working!' });
});
app.post('/compliance', autoPermissionGuard('COMPLIANCE'), (req: AuthenticatedRequest, res: Response) => {
    res.status(201).json({ success: true, message: 'Yes, POST /compliance route is working!' });
});

/**
 * @swagger
 * /compliance/{id}:
 *   put:
 *     summary: Update specific compliance record
 *     description: Update compliance record by ID (requires COMPLIANCE_UPDATE)
 *     tags: [Compliance]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Compliance record ID
 *     responses: 
 *       200: 
 *         description: Updated successfully
 *   delete:
 *     summary: Delete specific compliance record
 *     description: Delete compliance record by ID (requires COMPLIANCE_DELETE)
 *     tags: [Compliance]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Compliance record ID
 *     responses: 
 *       200: 
 *         description: Deleted successfully
 */
app.put('/compliance/:id', autoPermissionGuard('COMPLIANCE'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, PUT /compliance/${req.params.id} route is working!` });
});
app.delete('/compliance/:id', autoPermissionGuard('COMPLIANCE'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, DELETE /compliance/${req.params.id} route is working!` });
});


// --- REPORTS ---
/**
 * @swagger
 * /reports:
 *   get:
 *     summary: View all reports
 *     description: Retrieve all reports (requires REPORTS_READ)
 *     tags: [Reports]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       200: 
 *         description: Success - Reports route working
 *   post:
 *     summary: Create new report
 *     description: Create a new report (requires REPORTS_CREATE)
 *     tags: [Reports]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       201: 
 *         description: Created - Report created successfully
 */
app.get('/reports', autoPermissionGuard('REPORTS'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: 'Yes, GET /reports route is working!' });
});
app.post('/reports', autoPermissionGuard('REPORTS'), (req: AuthenticatedRequest, res: Response) => {
    res.status(201).json({ success: true, message: 'Yes, POST /reports route is working!' });
});

/**
 * @swagger
 * /reports/{id}:
 *   put:
 *     summary: Update specific report
 *     description: Update report by ID (requires REPORTS_UPDATE)
 *     tags: [Reports]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Report ID
 *     responses: 
 *       200: 
 *         description: Updated successfully
 *   delete:
 *     summary: Delete specific report
 *     description: Delete report by ID (requires REPORTS_DELETE)
 *     tags: [Reports]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Report ID
 *     responses: 
 *       200: 
 *         description: Deleted successfully
 */
app.put('/reports/:id', autoPermissionGuard('REPORTS'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, PUT /reports/${req.params.id} route is working!` });
});
app.delete('/reports/:id', autoPermissionGuard('REPORTS'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, DELETE /reports/${req.params.id} route is working!` });
});


// --- MESSAGES ---
/**
 * @swagger
 * /messages:
 *   get:
 *     summary: View all messages
 *     description: Retrieve all messages (requires MESSAGES_READ)
 *     tags: [Messages]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       200: 
 *         description: Success - Messages route working
 *   post:
 *     summary: Create new message
 *     description: Create a new message (requires MESSAGES_CREATE)
 *     tags: [Messages]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       201: 
 *         description: Created - Message created successfully
 */
app.get('/messages', autoPermissionGuard('MESSAGES'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: 'Yes, GET /messages route is working!' });
});
app.post('/messages', autoPermissionGuard('MESSAGES'), (req: AuthenticatedRequest, res: Response) => {
    res.status(201).json({ success: true, message: 'Yes, POST /messages route is working!' });
});

/**
 * @swagger
 * /messages/{id}:
 *   put:
 *     summary: Update specific message
 *     description: Update message by ID (requires MESSAGES_UPDATE)
 *     tags: [Messages]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Message ID
 *     responses: 
 *       200: 
 *         description: Updated successfully
 *   delete:
 *     summary: Delete specific message
 *     description: Delete message by ID (requires MESSAGES_DELETE)
 *     tags: [Messages]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Message ID
 *     responses: 
 *       200: 
 *         description: Deleted successfully
 */
app.put('/messages/:id', autoPermissionGuard('MESSAGES'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, PUT /messages/${req.params.id} route is working!` });
});
app.delete('/messages/:id', autoPermissionGuard('MESSAGES'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, DELETE /messages/${req.params.id} route is working!` });
});


// --- SUPPORT TICKETS ---
/**
 * @swagger
 * /support-tickets:
 *   get:
 *     summary: View all support tickets
 *     description: Retrieve all support tickets (requires SUPPORT_TICKETS_READ)
 *     tags: [Support Tickets]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       200: 
 *         description: Success - Support tickets route working
 *   post:
 *     summary: Create new support ticket
 *     description: Create a new support ticket (requires SUPPORT_TICKETS_CREATE)
 *     tags: [Support Tickets]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       201: 
 *         description: Created - Support ticket created successfully
 */
app.get('/support-tickets', autoPermissionGuard('SUPPORT_TICKETS'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: 'Yes, GET /support-tickets route is working!' });
});
app.post('/support-tickets', autoPermissionGuard('SUPPORT_TICKETS'), (req: AuthenticatedRequest, res: Response) => {
    res.status(201).json({ success: true, message: 'Yes, POST /support-tickets route is working!' });
});

/**
 * @swagger
 * /support-tickets/{id}:
 *   put:
 *     summary: Update specific support ticket
 *     description: Update support ticket by ID (requires SUPPORT_TICKETS_UPDATE)
 *     tags: [Support Tickets]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Support ticket ID
 *     responses: 
 *       200: 
 *         description: Updated successfully
 *   delete:
 *     summary: Delete specific support ticket
 *     description: Delete support ticket by ID (requires SUPPORT_TICKETS_DELETE)
 *     tags: [Support Tickets]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Support ticket ID
 *     responses: 
 *       200: 
 *         description: Deleted successfully
 */
app.put('/support-tickets/:id', autoPermissionGuard('SUPPORT_TICKETS'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, PUT /support-tickets/${req.params.id} route is working!` });
});
app.delete('/support-tickets/:id', autoPermissionGuard('SUPPORT_TICKETS'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, DELETE /support-tickets/${req.params.id} route is working!` });
});


// --- BADGE CREATION ---
/**
 * @swagger
 * /badge-creation:
 *   get:
 *     summary: View all badges
 *     description: Retrieve all badges (requires BADGE_CREATION_READ)
 *     tags: [Badge Creation]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       200: 
 *         description: Success - Badge creation route working
 *   post:
 *     summary: Create new badge
 *     description: Create a new badge (requires BADGE_CREATION_CREATE)
 *     tags: [Badge Creation]
 *     parameters: [ { $ref: '#/components/parameters/UserEmailHeader' } ]
 *     responses: 
 *       201: 
 *         description: Created - Badge created successfully
 */
app.get('/badge-creation', autoPermissionGuard('BADGE_CREATION'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: 'Yes, GET /badge-creation route is working!' });
});
app.post('/badge-creation', autoPermissionGuard('BADGE_CREATION'), (req: AuthenticatedRequest, res: Response) => {
    res.status(201).json({ success: true, message: 'Yes, POST /badge-creation route is working!' });
});

/**
 * @swagger
 * /badge-creation/{id}:
 *   put:
 *     summary: Update specific badge
 *     description: Update badge by ID (requires BADGE_CREATION_UPDATE)
 *     tags: [Badge Creation]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Badge ID
 *     responses: 
 *       200: 
 *         description: Updated successfully
 *   delete:
 *     summary: Delete specific badge
 *     description: Delete badge by ID (requires BADGE_CREATION_DELETE)
 *     tags: [Badge Creation]
 *     parameters:
 *       - { $ref: '#/components/parameters/UserEmailHeader' }
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Badge ID
 *     responses: 
 *       200: 
 *         description: Deleted successfully
 */
app.put('/badge-creation/:id', autoPermissionGuard('BADGE_CREATION'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, PUT /badge-creation/${req.params.id} route is working!` });
});
app.delete('/badge-creation/:id', autoPermissionGuard('BADGE_CREATION'), (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: `Yes, DELETE /badge-creation/${req.params.id} route is working!` });
});

// ==========================================
// 5. START SERVER
// ==========================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📚 API Documentation available at http://localhost:${PORT}/api-docs`);
});