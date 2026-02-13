import { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest } from '../middleware/authorize';

const prisma = new PrismaClient();

/**
 * Create a new badge
 * POST /badges
 */
export const createBadge = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, displayName, color, permissionIds } = req.body;

    // Validation
    if (!name || typeof name !== 'string' || name.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Name is required and must be a non-empty string'
      });
    }

    if (!displayName || typeof displayName !== 'string' || displayName.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Display name is required and must be a non-empty string'
      });
    }

    // Validate color format (hex color)
    if (color && typeof color === 'string') {
      const hexColorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
      if (!hexColorRegex.test(color)) {
        return res.status(400).json({
          success: false,
          error: 'Color must be a valid hex color (e.g., #3B82F6)'
        });
      }
    }

    // Validate permissionIds if provided
    if (permissionIds && !Array.isArray(permissionIds)) {
      return res.status(400).json({
        success: false,
        error: 'Permission IDs must be an array'
      });
    }

    // Check if badge name already exists
    const existingBadge = await prisma.badge.findUnique({
      where: { name: name.trim() }
    });

    if (existingBadge) {
      return res.status(400).json({
        success: false,
        error: 'A badge with this name already exists'
      });
    }

    // Verify all permission IDs exist
    if (permissionIds && permissionIds.length > 0) {
      const permissions = await prisma.permission.findMany({
        where: { id: { in: permissionIds } }
      });

      if (permissions.length !== permissionIds.length) {
        return res.status(400).json({
          success: false,
          error: 'One or more permission IDs are invalid'
        });
      }
    }

    // Create badge with permissions
    const badge = await prisma.badge.create({
      data: {
        name: name.trim(),
        displayName: displayName.trim(),
        color: color || '#3B82F6',
        permissions: permissionIds && permissionIds.length > 0 ? {
          create: permissionIds.map((permissionId: number) => ({
            permission: {
              connect: { id: permissionId }
            }
          }))
        } : undefined
      },
      include: {
        permissions: {
          include: {
            permission: true
          }
        }
      }
    });

    return res.status(201).json({
      success: true,
      message: 'Badge created successfully',
      badge: {
        id: badge.id,
        name: badge.name,
        displayName: badge.displayName,
        color: badge.color,
        createdAt: badge.createdAt,
        permissions: badge.permissions.map(bp => ({
          id: bp.permission.id,
          code: bp.permission.code
        }))
      }
    });
  } catch (error) {
    console.error('Error creating badge:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to create badge'
    });
  }
};

/**
 * Update an existing badge
 * PATCH /badges/:id
 */
export const updateBadge = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const badgeId = parseInt(req.params.id);
    const { displayName, color, permissionIds } = req.body;

    // Validate badge ID
    if (isNaN(badgeId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid badge ID'
      });
    }

    // Check if badge exists
    const existingBadge = await prisma.badge.findUnique({
      where: { id: badgeId }
    });

    if (!existingBadge) {
      return res.status(404).json({
        success: false,
        error: 'Badge not found'
      });
    }

    // Validate at least one field is provided
    if (!displayName && !color && !permissionIds) {
      return res.status(400).json({
        success: false,
        error: 'At least one field (displayName, color, or permissionIds) must be provided'
      });
    }

    // Validate displayName if provided
    if (displayName !== undefined) {
      if (typeof displayName !== 'string' || displayName.trim() === '') {
        return res.status(400).json({
          success: false,
          error: 'Display name must be a non-empty string'
        });
      }
    }

    // Validate color format if provided
    if (color !== undefined) {
      if (typeof color !== 'string') {
        return res.status(400).json({
          success: false,
          error: 'Color must be a string'
        });
      }
      const hexColorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
      if (!hexColorRegex.test(color)) {
        return res.status(400).json({
          success: false,
          error: 'Color must be a valid hex color (e.g., #3B82F6)'
        });
      }
    }

    // Validate permissionIds if provided
    if (permissionIds !== undefined) {
      if (!Array.isArray(permissionIds)) {
        return res.status(400).json({
          success: false,
          error: 'Permission IDs must be an array'
        });
      }

      // Verify all permission IDs exist
      if (permissionIds.length > 0) {
        const permissions = await prisma.permission.findMany({
          where: { id: { in: permissionIds } }
        });

        if (permissions.length !== permissionIds.length) {
          return res.status(400).json({
            success: false,
            error: 'One or more permission IDs are invalid'
          });
        }
      }
    }

    // Build update data
    const updateData: any = {};
    
    if (displayName !== undefined) {
      updateData.displayName = displayName.trim();
    }
    
    if (color !== undefined) {
      updateData.color = color;
    }

    // Handle permission updates separately if provided
    if (permissionIds !== undefined) {
      // First, delete existing permissions
      await prisma.badgePermission.deleteMany({
        where: { badgeId }
      });

      // Then create new permissions
      if (permissionIds.length > 0) {
        updateData.permissions = {
          create: permissionIds.map((permissionId: number) => ({
            permission: {
              connect: { id: permissionId }
            }
          }))
        };
      }
    }

    // Update badge
    const updatedBadge = await prisma.badge.update({
      where: { id: badgeId },
      data: updateData,
      include: {
        permissions: {
          include: {
            permission: true
          }
        }
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Badge updated successfully',
      badge: {
        id: updatedBadge.id,
        name: updatedBadge.name,
        displayName: updatedBadge.displayName,
        color: updatedBadge.color,
        createdAt: updatedBadge.createdAt,
        permissions: updatedBadge.permissions.map(bp => ({
          id: bp.permission.id,
          code: bp.permission.code
        }))
      }
    });
  } catch (error) {
    console.error('Error updating badge:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to update badge'
    });
  }
};

/**
 * Get all badges or a specific badge by ID
 * GET /badges or GET /badges/:id
 */
export const getBadges = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const badgeId = req.params.id ? parseInt(req.params.id) : null;

    // If ID is provided, get specific badge
    if (badgeId !== null) {
      if (isNaN(badgeId)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid badge ID'
        });
      }

      const badge = await prisma.badge.findUnique({
        where: { id: badgeId },
        include: {
          permissions: {
            include: {
              permission: true
            }
          }
        }
      });

      if (!badge) {
        return res.status(404).json({
          success: false,
          error: 'Badge not found'
        });
      }

      return res.status(200).json({
        success: true,
        badge: {
          id: badge.id,
          name: badge.name,
          displayName: badge.displayName,
          color: badge.color,
          createdAt: badge.createdAt,
          permissions: badge.permissions.map(bp => ({
            id: bp.permission.id,
            code: bp.permission.code
          }))
        }
      });
    }

    // Get all badges
    const badges = await prisma.badge.findMany({
      include: {
        permissions: {
          include: {
            permission: true
          }
        }
      },
      orderBy: {
        id: 'asc'
      }
    });

    return res.status(200).json({
      success: true,
      count: badges.length,
      badges: badges.map(badge => ({
        id: badge.id,
        name: badge.name,
        displayName: badge.displayName,
        color: badge.color,
        createdAt: badge.createdAt,
        permissions: badge.permissions.map(bp => ({
          id: bp.permission.id,
          code: bp.permission.code
        }))
      }))
    });
  } catch (error) {
    console.error('Error fetching badges:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to fetch badges'
    });
  }
};

/**
 * Delete a badge by ID
 * DELETE /badges/:id
 */
export const deleteBadge = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const badgeId = parseInt(req.params.id);

    // Validate badge ID
    if (isNaN(badgeId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid badge ID'
      });
    }

    // Check if badge exists
    const existingBadge = await prisma.badge.findUnique({
      where: { id: badgeId },
      include: {
        users: true
      }
    });

    if (!existingBadge) {
      return res.status(404).json({
        success: false,
        error: 'Badge not found'
      });
    }

    // Check if badge is assigned to any users
    if (existingBadge.users.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete badge that is assigned to users',
        message: `This badge is currently assigned to ${existingBadge.users.length} user(s)`
      });
    }

    // Delete associated permissions first
    await prisma.badgePermission.deleteMany({
      where: { badgeId }
    });

    // Delete the badge
    await prisma.badge.delete({
      where: { id: badgeId }
    });

    return res.status(200).json({
      success: true,
      message: 'Badge deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting badge:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to delete badge'
    });
  }
};

/**
 * Get badge permissions status
 * GET /badges/:id/permissions
 * Returns all available permissions with boolean flags indicating if the badge (from ID parameter) has them
 */
export const getUserBadgePermissions = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const badgeId = parseInt(req.params.id);

    // Validate badge ID
    if (isNaN(badgeId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid badge ID'
      });
    }

    // Check if badge exists and get its permissions
    const badge = await prisma.badge.findUnique({
      where: { id: badgeId },
      include: {
        permissions: {
          include: {
            permission: true
          }
        }
      }
    });

    if (!badge) {
      return res.status(404).json({
        success: false,
        error: 'Badge not found'
      });
    }

    // Get all available permissions from database
    const allPermissions = await prisma.permission.findMany({
      orderBy: {
        code: 'asc'
      }
    });

    // Get the badge's permissions (not the user's)
    const badgePermissionCodes = badge.permissions.map(bp => bp.permission.code);

    // Create response object with all permissions and boolean flags
    const permissionsStatus: Record<string, boolean> = {};
    
    allPermissions.forEach(permission => {
      permissionsStatus[permission.code] = badgePermissionCodes.includes(permission.code);
    });

    return res.status(200).json({
      success: true,
      badgeId: badgeId,
      badgeName: badge.name,
      badgeDisplayName: badge.displayName,
      permissions: permissionsStatus
    });
  } catch (error) {
    console.error('Error fetching badge permissions:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to fetch badge permissions'
    });
  }
};
