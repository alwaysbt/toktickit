import { Router, Request, Response } from "express";
import { getPrisma } from "../prisma.js";
import { requireAuth, requirePasswordChanged, requireRole } from "../middleware/auth.js";
import { hashPassword, validatePasswordPolicy } from "../utils/password.js";
import type { Role } from "@prisma/client";

export const adminRouter = Router();

// Strictly restrict all administrator endpoints to ADMINISTRATOR role
adminRouter.use(requireAuth);
adminRouter.use(requirePasswordChanged);
adminRouter.use(requireRole("ADMINISTRATOR"));

const VALID_ROLES: Role[] = ["REQUESTER", "IT_STAFF", "ADMINISTRATOR"];

// ---------------------------------------------------------------------------
// GET /api/admin/users - List users with optional search and role filtering
// ---------------------------------------------------------------------------
adminRouter.get("/users", async (req: Request, res: Response) => {
  try {
    const prisma = getPrisma();
    const { search, role } = req.query;

    const where: any = {};

    if (typeof search === "string" && search.trim()) {
      const q = search.trim();
      where.OR = [
        { fullName: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ];
    }

    if (typeof role === "string" && VALID_ROLES.includes(role as Role)) {
      where.role = role as Role;
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        isActive: true,
        mustChangePassword: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { id: "asc" },
    });

    res.status(200).json(users);
  } catch (err) {
    console.error("Error retrieving admin users:", err);
    res.status(500).json({ error: "InternalServerError", message: "Failed to retrieve user accounts" });
  }
});

// ---------------------------------------------------------------------------
// POST /api/admin/users - Provision a new user account
// ---------------------------------------------------------------------------
adminRouter.post("/users", async (req: Request, res: Response) => {
  try {
    const { fullName, email, role, isActive = true, initialPassword } = req.body || {};

    const trimmedName = typeof fullName === "string" ? fullName.trim() : "";
    const trimmedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 100) {
      return res.status(400).json({
        error: "BadRequest",
        message: "Full name is required and must be between 2 and 100 characters.",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      return res.status(400).json({
        error: "BadRequest",
        message: "A valid email address is required.",
      });
    }

    if (!role || !VALID_ROLES.includes(role as Role)) {
      return res.status(400).json({
        error: "BadRequest",
        message: "Role must be one of: REQUESTER, IT_STAFF, ADMINISTRATOR.",
      });
    }

    if (typeof initialPassword !== "string") {
      return res.status(400).json({
        error: "BadRequest",
        message: "Initial password is required.",
      });
    }

    const passwordValidation = validatePasswordPolicy(initialPassword);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        error: "BadRequest",
        message: passwordValidation.errors.join("; "),
      });
    }

    const prisma = getPrisma();

    // Check for duplicate email (BR-15 / AC-17)
    const existing = await prisma.user.findUnique({
      where: { email: trimmedEmail },
    });

    if (existing) {
      return res.status(409).json({
        error: "Conflict",
        message: "A user with this email address already exists.",
      });
    }

    const passwordHash = await hashPassword(initialPassword);

    const newUser = await prisma.user.create({
      data: {
        fullName: trimmedName,
        email: trimmedEmail,
        role: role as Role,
        isActive: Boolean(isActive),
        passwordHash,
        mustChangePassword: true, // BR-19: Force password change on first login
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        isActive: true,
        mustChangePassword: true,
        createdAt: true,
      },
    });

    res.status(201).json(newUser);
  } catch (err) {
    console.error("Error creating user:", err);
    res.status(500).json({ error: "InternalServerError", message: "Failed to create user account" });
  }
});

// ---------------------------------------------------------------------------
// PATCH /api/admin/users/:id - Edit user details
// ---------------------------------------------------------------------------
adminRouter.patch("/users/:id", async (req: Request, res: Response) => {
  try {
    const targetUserId = parseInt(req.params.id, 10);
    if (isNaN(targetUserId)) {
      return res.status(400).json({ error: "BadRequest", message: "Invalid user ID" });
    }

    const prisma = getPrisma();
    const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!targetUser) {
      return res.status(404).json({ error: "NotFound", message: "User not found" });
    }

    const { fullName, email, role, isActive } = req.body || {};
    const updates: any = {};

    if (fullName !== undefined) {
      const trimmedName = typeof fullName === "string" ? fullName.trim() : "";
      if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 100) {
        return res.status(400).json({
          error: "BadRequest",
          message: "Full name must be between 2 and 100 characters.",
        });
      }
      updates.fullName = trimmedName;
    }

    if (email !== undefined) {
      const trimmedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
        return res.status(400).json({
          error: "BadRequest",
          message: "A valid email address is required.",
        });
      }
      if (trimmedEmail !== targetUser.email) {
        const duplicate = await prisma.user.findUnique({ where: { email: trimmedEmail } });
        if (duplicate) {
          return res.status(409).json({
            error: "Conflict",
            message: "A user with this email address already exists.",
          });
        }
        updates.email = trimmedEmail;
      }
    }

    // Role validation
    if (role !== undefined) {
      if (!VALID_ROLES.includes(role as Role)) {
        return res.status(400).json({
          error: "BadRequest",
          message: "Role must be one of: REQUESTER, IT_STAFF, ADMINISTRATOR.",
        });
      }
      updates.role = role as Role;
    }

    if (isActive !== undefined) {
      updates.isActive = Boolean(isActive);
    }

    // Safety Invariant BR-16: No self-deactivation
    if (updates.isActive === false && targetUser.id === req.user!.id) {
      return res.status(400).json({
        error: "BadRequest",
        message: "You cannot deactivate your own account.",
      });
    }

    // Safety Invariant BR-17: Last active administrator protection
    if (targetUser.role === "ADMINISTRATOR" && targetUser.isActive) {
      const isDeactivating = updates.isActive === false;
      const isDemoting = updates.role && updates.role !== "ADMINISTRATOR";

      if (isDeactivating || isDemoting) {
        const activeAdminCount = await prisma.user.count({
          where: { role: "ADMINISTRATOR", isActive: true },
        });

        if (activeAdminCount <= 1) {
          return res.status(400).json({
            error: "BadRequest",
            message: "Cannot deactivate or demote the last active Administrator.",
          });
        }
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: targetUserId },
      data: updates,
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        isActive: true,
        mustChangePassword: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.status(200).json(updatedUser);
  } catch (err) {
    console.error("Error updating user:", err);
    res.status(500).json({ error: "InternalServerError", message: "Failed to update user account" });
  }
});

// ---------------------------------------------------------------------------
// POST /api/admin/users/:id/reset-password - Set new initial password
// ---------------------------------------------------------------------------
adminRouter.post("/users/:id/reset-password", async (req: Request, res: Response) => {
  try {
    const targetUserId = parseInt(req.params.id, 10);
    if (isNaN(targetUserId)) {
      return res.status(400).json({ error: "BadRequest", message: "Invalid user ID" });
    }

    const prisma = getPrisma();
    const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!targetUser) {
      return res.status(404).json({ error: "NotFound", message: "User not found" });
    }

    const { newInitialPassword } = req.body || {};
    if (typeof newInitialPassword !== "string") {
      return res.status(400).json({
        error: "BadRequest",
        message: "New initial password is required.",
      });
    }

    const passwordValidation = validatePasswordPolicy(newInitialPassword);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        error: "BadRequest",
        message: passwordValidation.errors.join("; "),
      });
    }

    const passwordHash = await hashPassword(newInitialPassword);

    await prisma.user.update({
      where: { id: targetUserId },
      data: {
        passwordHash,
        mustChangePassword: true, // BR-19: Force password change on next login
      },
    });

    res.status(200).json({
      message: "Initial password successfully set. User must change password upon next login.",
    });
  } catch (err) {
    console.error("Error resetting user password:", err);
    res.status(500).json({ error: "InternalServerError", message: "Failed to reset initial password" });
  }
});
