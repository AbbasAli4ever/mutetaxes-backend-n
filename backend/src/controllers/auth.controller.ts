import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AuthenticatedRequest } from "../middleware/authorize";

const prisma = new PrismaClient();

const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "";

if (!JWT_ACCESS_SECRET || !JWT_REFRESH_SECRET) {
  throw new Error("JWT secrets are not configured in environment variables");
}

/**
 * Login user and generate access + refresh tokens
 */
export const login = async (req: Request, res: Response): Promise<any> => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        error: "Bad Request",
        message: "Email and password are required",
      });
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        badges: {
          include: {
            badge: {
              include: {
                permissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      return res.status(401).json({
        error: "Unauthorized",
        message: "Invalid email or password",
      });
    }

    // Compare password with hashed password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        error: "Unauthorized",
        message: "Invalid email or password",
      });
    }

    // Update lastActive timestamp
    await prisma.user.update({
      where: { id: user.id },
      data: { lastActive: new Date() },
    });

    // Generate Access Token (15 minutes)
    const accessToken = jwt.sign({ userId: user.id }, JWT_ACCESS_SECRET, {
      expiresIn: "1d",
    });

    // Generate Refresh Token (7 days)
    const refreshToken = jwt.sign({ userId: user.id }, JWT_REFRESH_SECRET, {
      expiresIn: "7d",
    });

    // Get user permissions
    const permissions = user.badges.flatMap((userBadge) =>
      userBadge.badge.permissions.map(
        (badgePermission) => badgePermission.permission.code,
      ),
    );

    // Get user role (first badge name)
    const role = user.badges[0]?.badge.name || null;

    // Return tokens and user info (without password)
    return res.status(200).json({
      success: true,
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        permissions,
        role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      error: "Internal Server Error",
      message: "Failed to authenticate user",
    });
  }
};

/**
 * Refresh access token using refresh token
 */
export const refreshToken = async (
  req: Request,
  res: Response,
): Promise<any> => {
  try {
    const { refreshToken } = req.body;

    // Validate input
    if (!refreshToken) {
      return res.status(400).json({
        error: "Bad Request",
        message: "Refresh token is required",
      });
    }

    // Verify refresh token
    let decoded: any;
    try {
      decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
    } catch (error) {
      return res.status(403).json({
        error: "Forbidden",
        message: "Invalid or expired refresh token",
      });
    }

    // Check if user still exists
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });

    if (!user) {
      return res.status(404).json({
        error: "Not Found",
        message: "User not found",
      });
    }

    // Generate new Access Token (15 minutes)
    const newAccessToken = jwt.sign({ userId: user.id }, JWT_ACCESS_SECRET, {
      expiresIn: "15m",
    });

    return res.status(200).json({
      success: true,
      accessToken: newAccessToken,
    });
  } catch (error) {
    console.error("Token refresh error:", error);
    return res.status(500).json({
      error: "Internal Server Error",
      message: "Failed to refresh token",
    });
  }
};

/**
 * Get current user's permissions
 * Requires JWT authentication via attachUserPermissions middleware
 */
export const getMyPermissions = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<any> => {
  try {
    // User is already attached by attachUserPermissions middleware
    if (!req.user) {
      return res.status(401).json({
        error: "Unauthorized",
        message: "User authentication required",
      });
    }

    // Fetch full user details with badges and permissions
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        badges: {
          include: {
            badge: {
              include: {
                permissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({
        error: "Not Found",
        message: "User not found",
      });
    }

    // Extract permissions with only id, code, and displayName
    const permissions = user.badges.flatMap((userBadge) =>
      userBadge.badge.permissions.map((badgePermission) => ({
        id: badgePermission.permission.id,
        code: badgePermission.permission.code,
        displayName: badgePermission.permission.displayName,
      })),
    );

    // Get unique permissions (in case user has multiple badges with same permissions)
    const uniquePermissions = Array.from(
      new Map(permissions.map((p) => [p.code, p])).values(),
    );

    return res.status(200).json({
      permissions: uniquePermissions,
    });
  } catch (error) {
    console.error("Get my permissions error:", error);
    return res.status(500).json({
      error: "Internal Server Error",
      message: "Failed to fetch user permissions",
    });
  }
};

/**
 * Change the authenticated user's password
 * Requires JWT authentication via attachUserPermissions middleware
 * Validates current password before updating to new password
 */
export const changeMyPassword = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<any> => {
  try {
    // User is already attached by attachUserPermissions middleware
    if (!req.user) {
      return res.status(401).json({
        error: "Unauthorized",
        message: "User authentication required",
      });
    }

    const { currentPassword, newPassword } = req.body;

    // Validate input - ensure both passwords are provided
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: "Bad Request",
        message: "Current password and new password are required",
      });
    }

    // Validate new password length (minimum 8 characters recommended)
    if (newPassword.length < 8) {
      return res.status(400).json({
        error: "Bad Request",
        message: "New password must be at least 8 characters long",
      });
    }

    // Fetch user with password from database
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, password: true },
    });

    if (!user) {
      return res.status(404).json({
        error: "Not Found",
        message: "User not found",
      });
    }

    // Verify current password matches the stored hashed password
    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password,
    );

    if (!isCurrentPasswordValid) {
      return res.status(401).json({
        error: "Unauthorized",
        message: "Current password is incorrect",
      });
    }

    // Prevent setting the same password as the current one
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      return res.status(400).json({
        error: "Bad Request",
        message: "New password must be different from current password",
      });
    }

    // Hash the new password with bcrypt (salt rounds: 10)
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    // Update user's password in the database
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedNewPassword },
    });

    return res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change password error:", error);
    return res.status(500).json({
      error: "Internal Server Error",
      message: "Failed to change password",
    });
  }
};
