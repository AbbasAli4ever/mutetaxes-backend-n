import { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest } from '../middleware/authorize';

const prisma = new PrismaClient();

/**
 * Get all users with their roles (badges)
 * GET /users
 * Requires: USER_MANAGEMENT_READ permission
 */
export const getUsers = async (req: AuthenticatedRequest, res: Response) => {
  try {
    // Fetch all users with their badges
    const users = await prisma.user.findMany({
      include: {
        badges: {
          include: {
            badge: true
          }
        }
      }
    });

    // Format response with id, name, email, active, and role (badge displayName)
    const formattedUsers = users.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      active: user.active ? 'active' : 'inactive',
      role: user.badges.map(ub => ub.badge.displayName).join(', ')
    }));

    return res.status(200).json({
      success: true,
      users: formattedUsers
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to fetch users'
    });
  }
};

/**
 * Update user details (name, email, role, active)
 * PATCH /users/:id
 * Requires: USER_MANAGEMENT_UPDATE permission
 */
export const updateUser = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = parseInt(req.params.id);
    const { name, email, badgeId, active } = req.body;

    // Validate user ID
    if (isNaN(userId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid user ID'
      });
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Prepare update data
    const updateData: any = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim() === '') {
        return res.status(400).json({
          success: false,
          error: 'Name must be a non-empty string'
        });
      }
      updateData.name = name.trim();
    }

    if (email !== undefined) {
      if (typeof email !== 'string' || email.trim() === '') {
        return res.status(400).json({
          success: false,
          error: 'Email must be a non-empty string'
        });
      }
      // Check if email is already in use by another user
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({
          success: false,
          error: 'Email must be a valid email address'
        });
      }
      const emailExists = await prisma.user.findUnique({
        where: { email: email.trim().toLowerCase() }
      });
      if (emailExists && emailExists.id !== userId) {
        return res.status(400).json({
          success: false,
          error: 'Email is already in use by another user'
        });
      }
      updateData.email = email.trim().toLowerCase();
    }

    if (active !== undefined) {
      if (typeof active !== 'boolean') {
        return res.status(400).json({
          success: false,
          error: 'Active must be a boolean value'
        });
      }
      updateData.active = active;
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      include: {
        badges: {
          include: {
            badge: true
          }
        }
      }
    });

    // Handle badge update separately if provided
    if (badgeId !== undefined) {
      if (typeof badgeId !== 'number') {
        return res.status(400).json({
          success: false,
          error: 'Badge ID must be a number'
        });
      }

      // Verify badge exists
      const badge = await prisma.badge.findUnique({
        where: { id: badgeId }
      });

      if (!badge) {
        return res.status(400).json({
          success: false,
          error: 'Invalid badge ID - badge does not exist'
        });
      }

      // Remove existing badges
      await prisma.userBadge.deleteMany({
        where: { userId: userId }
      });

      // Assign new badge
      await prisma.userBadge.create({
        data: {
          userId: userId,
          badgeId: badgeId
        }
      });

      // Fetch updated user with new badge
      const userWithNewBadge = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          badges: {
            include: {
              badge: true
            }
          }
        }
      });

      return res.status(200).json({
        success: true,
        message: 'User updated successfully',
        user: {
          id: userWithNewBadge!.id,
          name: userWithNewBadge!.name,
          email: userWithNewBadge!.email,
          active: userWithNewBadge!.active ? 'active' : 'inactive',
          role: userWithNewBadge!.badges.map(ub => ub.badge.displayName).join(', ')
        }
      });
    }

    return res.status(200).json({
      success: true,
      message: 'User updated successfully',
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        active: updatedUser.active ? 'active' : 'inactive',
        role: updatedUser.badges.map(ub => ub.badge.displayName).join(', ')
      }
    });
  } catch (error) {
    console.error('Error updating user:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to update user'
    });
  }
};

/**
 * Delete a user
 * DELETE /users/:id
 * Requires: USER_MANAGEMENT_DELETE permission
 */
export const deleteUser = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = parseInt(req.params.id);

    // Validate user ID
    if (isNaN(userId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid user ID'
      });
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Delete related records first to avoid foreign key constraint issues
    // Delete user badges
    await prisma.userBadge.deleteMany({
      where: { userId: userId }
    });

    // Delete user documents
    await prisma.document.deleteMany({
      where: { authorId: userId }
    });

    // Delete or update registrations (depending on business logic)
    // For now, we'll set clientId to null for registrations
    await prisma.registration.updateMany({
      where: { clientId: userId },
      data: { clientId: null }
    });

    // Update registration documents where user was uploader
    await prisma.registrationDocument.updateMany({
      where: { uploadedBy: userId },
      data: { uploadedBy: null }
    });

    // Update registration documents where user was verifier
    await prisma.registrationDocument.updateMany({
      where: { verifiedBy: userId },
      data: { verifiedBy: null }
    });

    // Now delete the user
    await prisma.user.delete({
      where: { id: userId }
    });

    return res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to delete user'
    });
  }
};
