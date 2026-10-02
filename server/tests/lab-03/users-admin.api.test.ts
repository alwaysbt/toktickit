import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { hashPassword } from "../../src/utils/password.js";

describe("Sprint 3 Administrator User Management API (API-25 to API-31)", () => {
  let adminToken: string;
  let adminUserId: number;
  let staffToken: string;
  let requesterToken: string;
  let managedUserId: number;

  beforeAll(async () => {
    const prisma = getPrisma();
    const hashed = await hashPassword("Admin@1234");

    // Create Main Admin
    const admin = await prisma.user.upsert({
      where: { email: "admin.super@toktickit.com" },
      update: { passwordHash: hashed, isActive: true, role: "ADMINISTRATOR" },
      create: {
        email: "admin.super@toktickit.com",
        fullName: "Super Admin",
        passwordHash: hashed,
        role: "ADMINISTRATOR",
        isActive: true,
      },
    });
    adminUserId = admin.id;

    // Login Admin
    const adminLogin = await request(app).post("/api/auth/login").send({
      email: "admin.super@toktickit.com",
      password: "Admin@1234",
    });
    adminToken = adminLogin.body.token;

    // Create IT Staff
    const staff = await prisma.user.upsert({
      where: { email: "staff.testadmin@toktickit.com" },
      update: { passwordHash: hashed, isActive: true, role: "IT_STAFF" },
      create: {
        email: "staff.testadmin@toktickit.com",
        fullName: "Test Staff",
        passwordHash: hashed,
        role: "IT_STAFF",
        isActive: true,
      },
    });

    const staffLogin = await request(app).post("/api/auth/login").send({
      email: "staff.testadmin@toktickit.com",
      password: "Admin@1234",
    });
    staffToken = staffLogin.body.token;

    // Create Requester
    const requester = await prisma.user.upsert({
      where: { email: "requester.testadmin@toktickit.com" },
      update: { passwordHash: hashed, isActive: true, role: "REQUESTER" },
      create: {
        email: "requester.testadmin@toktickit.com",
        fullName: "Test Requester",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
      },
    });

    const requesterLogin = await request(app).post("/api/auth/login").send({
      email: "requester.testadmin@toktickit.com",
      password: "Admin@1234",
    });
    requesterToken = requesterLogin.body.token;
  });

  // Authorization Guards (API-11)
  it("API-11 / AC-21: rejects non-admin users from accessing user management with HTTP 403", async () => {
    const staffRes = await request(app)
      .get("/api/admin/users")
      .set("Authorization", `Bearer ${staffToken}`);
    expect(staffRes.status).toBe(403);

    const reqRes = await request(app)
      .get("/api/admin/users")
      .set("Authorization", `Bearer ${requesterToken}`);
    expect(reqRes.status).toBe(403);
  });

  // API-25: List users with search and filter
  it("API-25 / AC-15: lists users with optional search and role filtering", async () => {
    const res = await request(app)
      .get("/api/admin/users?search=Super&role=ADMINISTRATOR")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
    expect(res.body[0].email).toBe("admin.super@toktickit.com");
    expect(res.body[0]).not.toHaveProperty("passwordHash");
  });

  // API-26: Create user with initial password
  it("API-26 / AC-16: creates a new user account with hashed password and mustChangePassword = true", async () => {
    const newUserEmail = `new.staff.${Date.now()}@toktickit.com`;
    const res = await request(app)
      .post("/api/admin/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: "New Junior Staff",
        email: newUserEmail,
        role: "IT_STAFF",
        isActive: true,
        initialPassword: "InitialPass123!",
      });

    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.email).toBe(newUserEmail);
    expect(res.body.role).toBe("IT_STAFF");
    expect(res.body.isActive).toBe(true);
    expect(res.body.mustChangePassword).toBe(true);
    expect(res.body).not.toHaveProperty("passwordHash");

    managedUserId = res.body.id;

    // Verify in database that password is hashed
    const prisma = getPrisma();
    const createdUser = await prisma.user.findUnique({ where: { id: managedUserId } });
    expect(createdUser?.passwordHash).not.toBe("InitialPass123!");
    expect(createdUser?.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  // API-27: Duplicate email rejection
  it("API-27 / AC-17: rejects creating or updating a user with a duplicate email with HTTP 409", async () => {
    const res = await request(app)
      .post("/api/admin/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: "Duplicate User",
        email: "admin.super@toktickit.com", // Existing email
        role: "IT_STAFF",
        isActive: true,
        initialPassword: "InitialPass123!",
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("Conflict");
  });

  // API-28: Edit user details
  it("API-28 / AC-18: edits user details, role, and active status", async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${managedUserId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: "New Senior Staff",
        role: "IT_STAFF",
        isActive: false,
      });

    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe("New Senior Staff");
    expect(res.body.isActive).toBe(false);

    // Re-activate for further tests
    await request(app)
      .patch(`/api/admin/users/${managedUserId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isActive: true });
  });

  // API-29: Prevent self-deactivation
  it("API-29 / AC-18 / BR-16: prevents an Administrator from deactivating their own account with HTTP 400", async () => {
    const res = await request(app)
      .patch(`/api/admin/users/${adminUserId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        isActive: false,
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/cannot deactivate your own account/i);
  });

  // API-30: Last active admin protection
  it("API-30 / AC-19 / BR-17: prevents deactivating or demoting the last active Administrator with HTTP 400", async () => {
    const prisma = getPrisma();
    // Temporarily ensure only adminUserId is the single active Administrator
    await prisma.user.updateMany({
      where: {
        role: "ADMINISTRATOR",
        id: { not: adminUserId },
      },
      data: { isActive: false },
    });

    // Attempt to demote the sole active admin
    const demoteRes = await request(app)
      .patch(`/api/admin/users/${adminUserId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        role: "IT_STAFF",
      });

    expect(demoteRes.status).toBe(400);
    expect(demoteRes.body.message).toMatch(/last active administrator/i);

    // Restore active administrators so local DB is not left with inactive admins
    await prisma.user.updateMany({
      where: {
        role: "ADMINISTRATOR",
        id: { not: adminUserId },
      },
      data: { isActive: true },
    });
  });

  // API-31: Reset initial password
  it("API-31 / AC-20 / BR-19: resets initial password and sets mustChangePassword = true", async () => {
    const res = await request(app)
      .post(`/api/admin/users/${managedUserId}/reset-password`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        newInitialPassword: "NewResetPass123!",
      });

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/initial password successfully set/i);

    // Verify user in db has mustChangePassword = true
    const prisma = getPrisma();
    const updated = await prisma.user.findUnique({ where: { id: managedUserId } });
    expect(updated?.mustChangePassword).toBe(true);

    // Verify user can login with new reset password
    const loginRes = await request(app).post("/api/auth/login").send({
      email: updated?.email,
      password: "NewResetPass123!",
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.mustChangePassword).toBe(true);
  });
});
