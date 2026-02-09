import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Extended Request interface for user context
export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    email: string;
    name: string;
    permissions: string[]; // User's permission keys
  };
}

/**
 * Permission mapping for specific API actions
 */
export const PERMISSION_KEYS = {
  // Registrations
  READ_REGISTRATIONS: 'REGISTRATIONS_READ',
  CREATE_REGISTRATIONS: 'REGISTRATIONS_CREATE', 
  UPDATE_REGISTRATIONS: 'REGISTRATIONS_UPDATE',
  DELETE_REGISTRATIONS: 'REGISTRATIONS_DELETE',
  
  // User Management
  READ_USERS: 'USER_MANAGEMENT_READ',
  CREATE_USERS: 'USER_MANAGEMENT_CREATE',
  UPDATE_USERS: 'USER_MANAGEMENT_UPDATE', 
  DELETE_USERS: 'USER_MANAGEMENT_DELETE',
  
  // Payments
  READ_PAYMENTS: 'PAYMENTS_READ',
  CREATE_PAYMENTS: 'PAYMENTS_CREATE',
  UPDATE_PAYMENTS: 'PAYMENTS_UPDATE',
  DELETE_PAYMENTS: 'PAYMENTS_DELETE',
  
  // Compliance
  READ_COMPLIANCE: 'COMPLIANCE_READ',
  CREATE_COMPLIANCE: 'COMPLIANCE_CREATE',
  UPDATE_COMPLIANCE: 'COMPLIANCE_UPDATE',
  DELETE_COMPLIANCE: 'COMPLIANCE_DELETE',
  
  // Reports
  READ_REPORTS: 'REPORTS_READ',
  CREATE_REPORTS: 'REPORTS_CREATE',
  UPDATE_REPORTS: 'REPORTS_UPDATE',
  DELETE_REPORTS: 'REPORTS_DELETE',
  
  // Messages
  READ_MESSAGES: 'MESSAGES_READ',
  CREATE_MESSAGES: 'MESSAGES_CREATE',
  UPDATE_MESSAGES: 'MESSAGES_UPDATE',
  DELETE_MESSAGES: 'MESSAGES_DELETE',
  
  // Support Tickets
  READ_SUPPORT_TICKETS: 'SUPPORT_TICKETS_READ',
  CREATE_SUPPORT_TICKETS: 'SUPPORT_TICKETS_CREATE',
  UPDATE_SUPPORT_TICKETS: 'SUPPORT_TICKETS_UPDATE',
  DELETE_SUPPORT_TICKETS: 'SUPPORT_TICKETS_DELETE',
  
  // Badge Creation
  READ_BADGE_CREATION: 'BADGE_CREATION_READ',
  CREATE_BADGE_CREATION: 'BADGE_CREATION_CREATE',
  UPDATE_BADGE_CREATION: 'BADGE_CREATION_UPDATE',
  DELETE_BADGE_CREATION: 'BADGE_CREATION_DELETE'
} as const;

/**
 * Main middleware - loads user and attaches their permissions to request
 * This runs once and attaches all user permissions
 */
export const attachUserPermissions = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userEmail = req.headers['user-email'] as string;
    
    if (!userEmail) {
      return res.status(401).json({ 
        error: 'Unauthorized', 
        message: 'User email header is required for API access'
      });
    }

    // Find user with their badges and permissions
    const user = await prisma.user.findUnique({
      where: { email: userEmail },
      include: {
        badges: {
          include: {
            badge: {
              include: {
                permissions: {
                  include: {
                    permission: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!user) {
      return res.status(401).json({ 
        error: 'Unauthorized', 
        message: 'User not found'
      });
    }

    // Get all user permission keys
    const userPermissions = user.badges.flatMap(userBadge => 
      userBadge.badge.permissions.map(badgePermission => 
        badgePermission.permission.code
      )
    );

    // Attach user and all their permissions to request
    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      permissions: userPermissions
    };

    next();
  } catch (error) {
    console.error('User permission loading error:', error);
    res.status(500).json({ 
      error: 'Internal Server Error', 
      message: 'Failed to load user permissions'
    });
  }
};

/**
 * Check if user has required permission key for the route
 * This checks the already-loaded permissions from the request
 */
export const requirePermission = (requiredKey: string) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      // User and permissions should already be attached by attachUserPermissions middleware
      if (!req.user) {
        return res.status(401).json({ 
          error: 'Unauthorized', 
          message: 'User not authenticated'
        });
      }

      // Check if user has the required permission
      const hasPermission = req.user.permissions.includes(requiredKey);

      if (!hasPermission) {
        return res.status(403).json({ 
          error: 'Forbidden', 
          message: `Missing required permission: ${requiredKey}`,
          userPermissions: req.user.permissions,
          requiredKey: requiredKey
        });
      }

      next();
    } catch (error) {
      console.error('Permission check error:', error);
      res.status(500).json({ 
        error: 'Internal Server Error', 
        message: 'Permission check failed',
        requiredKey: requiredKey
      });
    }
  };
};

/**
 * Automated middleware factory that detects HTTP method and maps to required permission
 * Example: autoPermissionGuard('REGISTRATIONS') + GET request = requires REGISTRATIONS_READ
 */
export const autoPermissionGuard = (resourceName: string) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      // User and permissions should already be attached by attachUserPermissions middleware
      if (!req.user) {
        return res.status(401).json({ 
          error: 'Unauthorized', 
          message: 'User not authenticated'
        });
      }

      // Map HTTP methods to actions
      const methodToAction: { [key: string]: string } = {
        'GET': 'READ',
        'POST': 'CREATE', 
        'PUT': 'UPDATE',
        'PATCH': 'UPDATE',
        'DELETE': 'DELETE'
      };

      const httpMethod = req.method.toUpperCase();
      const action = methodToAction[httpMethod];

      if (!action) {
        return res.status(405).json({
          error: 'Method Not Allowed',
          message: `HTTP method ${httpMethod} is not supported`,
          supportedMethods: Object.keys(methodToAction)
        });
      }

      // Construct the required permission key: RESOURCE_ACTION
      const requiredPermission = `${resourceName}_${action}`;

      // Check if user has the required permission
      const hasPermission = req.user.permissions.includes(requiredPermission);

      if (!hasPermission) {
        return res.status(403).json({ 
          error: 'Forbidden', 
          message: `Missing required permission: ${requiredPermission}`,
          httpMethod: httpMethod,
          detectedAction: action,
          resourceName: resourceName,
          userPermissions: req.user.permissions,
          requiredPermission: requiredPermission
        });
      }

      // Add detected permission info to request for debugging/logging
      (req as any).detectedPermission = {
        resourceName,
        action,
        requiredPermission,
        httpMethod
      };

      next();
    } catch (error) {
      console.error('Auto permission guard error:', error);
      res.status(500).json({ 
        error: 'Internal Server Error', 
        message: 'Permission check failed',
        resourceName: resourceName
      });
    }
  };
};

// Legacy functions for backwards compatibility
export const hasPermissionKey = async (userEmail: string, requiredKey: string) => {
  // This is now just used for standalone permission checks
  const req = { headers: { 'user-email': userEmail } } as any;
  const mockRes = {} as any;
  let result: any = null;
  
  await attachUserPermissions(req, mockRes, () => {
    result = {
      hasPermission: req.user?.permissions.includes(requiredKey) || false,
      user: req.user ? { id: req.user.id, email: req.user.email, name: req.user.name } : undefined,
      error: req.user?.permissions.includes(requiredKey) ? undefined : `Missing required permission key: ${requiredKey}`
    };
  });
  
  return result;
};

export const requirePermissionKey = requirePermission;
export const authorize = requirePermission;