import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { hashPassword } from "../../src/utils/password.js";

describe("Lab 4 Staff & Admin Dashboard API (API-11, API-12 / AC-10 / FR-11, FR-12)", () => {
  let requesterToken: string;
  let staffToken: string;
  let staffUserId: number;
  let adminToken: string;

  beforeAll(async () => {
    const prisma = getPrisma();
    const hashed = await hashPassword("Password123!");

    // Requester User
    await prisma.user.upsert({
      where: { email: "staffdash.req@toktickit.com" },
      update: { passwordHash: hashed, isActive: true, mustChangePassword: false },
      create: {
        email: "staffdash.req@toktickit.com",
        fullName: "StaffDash Requester",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
        mustChangePassword: false,
      },
    });

    // IT Staff User
    const staff = await prisma.user.upsert({
      where: { email: "staffdash.staff@toktickit.com" },
      update: { passwordHash: hashed, isActive: true, mustChangePassword: false },
      create: {
        email: "staffdash.staff@toktickit.com",
        fullName: "StaffDash IT Staff",
        passwordHash: hashed,
        role: "IT_STAFF",
        isActive: true,
        mustChangePassword: false,
      },
    });
    staffUserId = staff.id;

    // Administrator User
    await prisma.user.upsert({
      where: { email: "staffdash.admin@toktickit.com" },
      update: { passwordHash: hashed, isActive: true, mustChangePassword: false },
      create: {
        email: "staffdash.admin@toktickit.com",
        fullName: "StaffDash Admin",
        passwordHash: hashed,
        role: "ADMINISTRATOR",
        isActive: true,
        mustChangePassword: false,
      },
    });

    // Obtain tokens
    const reqRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "staffdash.req@toktickit.com", password: "Password123!" });
    requesterToken = reqRes.body.token;

    const staffRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "staffdash.staff@toktickit.com", password: "Password123!" });
    staffToken = staffRes.body.token;

    const adminRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "staffdash.admin@toktickit.com", password: "Password123!" });
    adminToken = adminRes.body.token;
  });

  it("rejects unauthenticated request with 401 Unauthorized", async () => {
    const res = await request(app).get("/api/dashboard/staff");
    expect(res.status).toBe(401);
  });

  it("API-12 / AC-10: rejects Requester access with 403 Forbidden", async () => {
    const res = await request(app)
      .get("/api/dashboard/staff")
      .set("Authorization", `Bearer ${requesterToken}`);

    expect(res.status).toBe(403);
    expect(res.body).toHaveProperty("error", "Forbidden");
  });

  it("API-11 / AC-10: returns operational metrics for IT Staff without adminMetrics", async () => {
    const res = await request(app)
      .get("/api/dashboard/staff")
      .set("Authorization", `Bearer ${staffToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("metrics");
    expect(res.body).toHaveProperty("recentTickets");

    const { metrics, recentTickets, adminMetrics } = res.body;

    // Operational counters
    expect(typeof metrics.unassigned).toBe("number");
    expect(typeof metrics.myAssigned).toBe("number");
    expect(metrics).toHaveProperty("byStatus");
    expect(metrics.byStatus).toHaveProperty("New");
    expect(metrics.byStatus).toHaveProperty("Open");
    expect(metrics.byStatus).toHaveProperty("InProgress");
    expect(metrics.byStatus).toHaveProperty("WaitingForRequester");
    expect(metrics.byStatus).toHaveProperty("Resolved");

    expect(metrics).toHaveProperty("byPriority");
    expect(metrics.byPriority).toHaveProperty("CRITICAL");
    expect(metrics.byPriority).toHaveProperty("HIGH");
    expect(metrics.byPriority).toHaveProperty("MEDIUM");
    expect(metrics.byPriority).toHaveProperty("LOW");

    // Recent tickets array
    expect(Array.isArray(recentTickets)).toBe(true);

    // IT Staff should NOT receive adminMetrics
    expect(adminMetrics).toBeUndefined();
  });

  it("API-11 / AC-10: returns operational metrics AND adminMetrics for Administrator", async () => {
    const res = await request(app)
      .get("/api/dashboard/staff")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("metrics");
    expect(res.body).toHaveProperty("recentTickets");
    expect(res.body).toHaveProperty("adminMetrics");

    const { adminMetrics } = res.body;
    expect(typeof adminMetrics.totalUsers).toBe("number");
    expect(typeof adminMetrics.activeStaff).toBe("number");
    expect(typeof adminMetrics.activeRequesters).toBe("number");
    expect(adminMetrics.totalUsers).toBeGreaterThan(0);
    expect(adminMetrics.activeStaff).toBeGreaterThan(0);
    expect(adminMetrics.activeRequesters).toBeGreaterThan(0);
  });
});
