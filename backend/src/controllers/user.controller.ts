import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

/**
 * Create a new user and assign a badge
 * POST /users/create
 */
export const createUser = async (req: Request, res: Response) => {
  try {
    const { email, password, name, badgeId } = req.body;

    // Validation
    if (!email || typeof email !== 'string' || email.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Email is required and must be a non-empty string'
      });
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Email must be a valid email address'
      });
    }

    if (!password || typeof password !== 'string' || password.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Password is required and must be a non-empty string'
      });
    }

    if (!name || typeof name !== 'string' || name.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Name is required and must be a non-empty string'
      });
    }

    if (!badgeId || typeof badgeId !== 'number') {
      return res.status(400).json({
        success: false,
        error: 'Badge ID is required and must be a number'
      });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() }
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'A user with this email already exists'
      });
    }

    // Verify badge exists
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
      return res.status(400).json({
        success: false,
        error: 'Invalid badge ID - badge does not exist'
      });
    }

    // Create user with badge assignment
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const user = await prisma.user.create({
      data: {
        email: email.trim().toLowerCase(),
        password: hashedPassword,
        name: name.trim(),
        badges: {
          create: {
            badge: {
              connect: { id: badgeId }
            }
          }
        }
      },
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

    return res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        badges: user.badges.map(ub => ({
          id: ub.badge.id,
          name: ub.badge.name,
          displayName: ub.badge.displayName,
          color: ub.badge.color,
          permissions: ub.badge.permissions.map(bp => ({
            id: bp.permission.id,
            code: bp.permission.code
          }))
        }))
      }
    });
  } catch (error) {
    console.error('Error creating user:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to create user'
    });
  }
};
