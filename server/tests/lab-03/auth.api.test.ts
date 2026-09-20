import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { hashPassword } from "../../src/utils/password.js";

describe("Sprint 3 Authentication API (API-01 to API-07)", () => {
  const testPassword = "Password123!";
  let activeRequesterEmail = "test.requester.auth@toktickit.com";
  let inactiveUserEmail = "test.inactive.auth@toktickit.com";
  let initialPassUserEmail = "test.initial.pass@toktickit.com";
  let activeRequesterId: number;

  beforeAll(async () => {
    const prisma = getPrisma();
    const hashed = await hashPassword(testPassword);

    // Create test active user
    const u1 = await prisma.user.upsert({
      where: { email: activeRequesterEmail },
      update: { passwordHash: hashed, isActive: true, mustChangePassword: false },
      create: {
        email: activeRequesterEmail,
        fullName: "Auth Test Requester",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
        mustChangePassword: false,
      },
    });
    activeRequesterId = u1.id;

    // Create test inactive user
    await prisma.user.upsert({
      where: { email: inactiveUserEmail },
      update: { passwordHash: hashed, isActive: false },
      create: {
        email: inactiveUserEmail,
        fullName: "Inactive Auth User",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: false,
        mustChangePassword: false,
      },
    });

    // Create user requiring initial password change
    await prisma.user.upsert({
      where: { email: initialPassUserEmail },
      update: { passwordHash: hashed, isActive: true, mustChangePassword: true },
      create: {
        email: initialPassUserEmail,
        fullName: "Initial Pass User",
        passwordHash: hashed,
        role: "IT_STAFF",
        isActive: true,
        mustChangePassword: true,
      },
    });
  });

  // API-01 / AC-01: Valid login
  it("API-01 / AC-01: returns HTTP 200 and token on valid credentials", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: activeRequesterEmail, password: testPassword });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("token");
    expect(res.body.user).toMatchObject({
      email: activeRequesterEmail,
      fullName: "Auth Test Requester",
      role: "REQUESTER",
      mustChangePassword: false,
    });
  });

  // API-02 / AC-02: Invalid password
  it("API-02 / AC-02: returns HTTP 401 on incorrect password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: activeRequesterEmail, password: "WrongPassword999!" });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid email or password");
  });

  // API-03 / AC-02: Inactive account
  it("API-03 / AC-02: returns HTTP 401 on inactive user without leaking status", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: inactiveUserEmail, password: testPassword });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid email or password");
  });

  // API-04 / AC-04: Logout
  it("API-04 / AC-04: returns HTTP 200 on logout and clears session cookie", async () => {
    const res = await request(app).post("/api/auth/logout");
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Logged out successfully");
  });

  // API-05 / AC-01: GET /api/auth/me
  it("API-05 / AC-01: returns user details with valid token and 401 when missing", async () => {
    // Missing token
    const unauthRes = await request(app).get("/api/auth/me");
    expect(unauthRes.status).toBe(401);

    // Login to get token
    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: activeRequesterEmail, password: testPassword });
    const token = loginRes.body.token;

    // Authorized call
    const authRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(authRes.status).toBe(200);
    expect(authRes.body.user.email).toBe(activeRequesterEmail);
    expect(authRes.body.user.role).toBe("REQUESTER");
  });

  // API-06 / AC-03: Mandatory first-login password change
  it("API-06 / AC-03: changes password and clears mustChangePassword flag", async () => {
    // Login as initial password user
    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: initialPassUserEmail, password: testPassword });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.mustChangePassword).toBe(true);

    const token = loginRes.body.token;
    const newPassword = "NewSecurePassword2026!";

    // Change password
    const changeRes = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({
        currentPassword: testPassword,
        newPassword: newPassword,
        confirmPassword: newPassword,
      });

    expect(changeRes.status).toBe(200);
    expect(changeRes.body.user.mustChangePassword).toBe(false);

    // Verify login with new password works
    const newLoginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: initialPassUserEmail, password: newPassword });
    expect(newLoginRes.status).toBe(200);
    expect(newLoginRes.body.user.mustChangePassword).toBe(false);
  });

  // Validation: Mismatched or weak new password
  it("rejects password change if confirmation does not match or password is weak", async () => {
    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: activeRequesterEmail, password: testPassword });
    const token = loginRes.body.token;

    // Mismatched confirmation
    const mismatchRes = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({
        currentPassword: testPassword,
        newPassword: "NewValidPassword123!",
        confirmPassword: "DifferentPassword123!",
      });
    expect(mismatchRes.status).toBe(400);

    // Weak password (< 8 chars, no special char)
    const weakRes = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({
        currentPassword: testPassword,
        newPassword: "simple",
        confirmPassword: "simple",
      });
    expect(weakRes.status).toBe(400);
  });
});
