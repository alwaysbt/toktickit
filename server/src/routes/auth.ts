import { Router, Request, Response } from "express";
import { getPrisma } from "../prisma.js";
import { comparePassword, hashPassword, validatePasswordPolicy } from "../utils/password.js";
import { generateToken } from "../utils/jwt.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

// POST /api/auth/login
authRouter.post("/login", async (req: Request, res: Response) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    res.status(400).json({
      error: "ValidationError",
      message: "Email and password are required",
    });
    return;
  }

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { email: String(email).trim().toLowerCase() },
  });

  // Safe failure: Don't leak existence of inactive accounts (BR-01)
  if (!user || !user.isActive) {
    res.status(401).json({
      error: "AuthenticationFailed",
      message: "Invalid email or password",
    });
    return;
  }

  const isPasswordValid = await comparePassword(String(password), user.passwordHash);
  if (!isPasswordValid) {
    res.status(401).json({
      error: "AuthenticationFailed",
      message: "Invalid email or password",
    });
    return;
  }

  const tokenPayload = {
    id: user.id,
    email: user.email,
    role: user.role,
    fullName: user.fullName,
    mustChangePassword: user.mustChangePassword,
  };

  const token = generateToken(tokenPayload);

  // Set HTTP-only cookie
  res.cookie("toktickit_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000,
  });

  res.status(200).json({
    token,
    user: tokenPayload,
  });
});

// POST /api/auth/logout
authRouter.post("/logout", (_req: Request, res: Response) => {
  res.clearCookie("toktickit_token");
  res.status(200).json({
    message: "Logged out successfully",
  });
});

// GET /api/auth/me
authRouter.get("/me", requireAuth, async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized", message: "Not authenticated" });
    return;
  }

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
  });

  if (!user || !user.isActive) {
    res.status(401).json({ error: "Unauthorized", message: "User account inactive or not found" });
    return;
  }

  res.status(200).json({
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    },
  });
});

// POST /api/auth/change-password
authRouter.post("/change-password", requireAuth, async (req: Request, res: Response) => {
  const { currentPassword, newPassword, confirmPassword } = req.body || {};

  if (!currentPassword || !newPassword) {
    res.status(400).json({
      error: "ValidationError",
      message: "Current password and new password are required",
    });
    return;
  }

  if (newPassword !== confirmPassword) {
    res.status(400).json({
      error: "ValidationError",
      message: "New password and confirmation do not match",
    });
    return;
  }

  const policy = validatePasswordPolicy(String(newPassword));
  if (!policy.isValid) {
    res.status(400).json({
      error: "ValidationError",
      message: policy.errors[0],
      details: policy.errors.map((msg) => ({ field: "newPassword", message: msg })),
    });
    return;
  }

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
  });

  if (!user) {
    res.status(404).json({ error: "NotFound", message: "User not found" });
    return;
  }

  const isCurrentMatch = await comparePassword(String(currentPassword), user.passwordHash);
  if (!isCurrentMatch) {
    res.status(400).json({
      error: "ValidationError",
      message: "Current password is incorrect",
      details: [{ field: "currentPassword", message: "Current password is incorrect" }],
    });
    return;
  }

  const newHash = await hashPassword(String(newPassword));
  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: newHash,
      mustChangePassword: false,
    },
  });

  const updatedPayload = {
    id: updatedUser.id,
    email: updatedUser.email,
    role: updatedUser.role,
    fullName: updatedUser.fullName,
    mustChangePassword: false,
  };

  const newToken = generateToken(updatedPayload);

  res.cookie("toktickit_token", newToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000,
  });

  res.status(200).json({
    message: "Password changed successfully",
    token: newToken,
    user: updatedPayload,
  });
});
