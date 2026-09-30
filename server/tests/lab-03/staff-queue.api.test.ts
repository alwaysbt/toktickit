import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { hashPassword } from "../../src/utils/password.js";
import type { Priority } from "@prisma/client";

describe("Sprint 3 IT Staff Ticket Queue API (API-10, API-12, API-13 / AC-09)", () => {
  let requesterToken: string;
  let itStaffToken: string;
  let adminToken: string;
  let itStaffId: number;
  let requesterId: number;

  beforeAll(async () => {
    const prisma = getPrisma();
    const hashed = await hashPassword("Password123!");

    // Setup Category and System
    const category = await prisma.category.upsert({
      where: { name: "Network" },
      update: {},
      create: { name: "Network" },
    });

    const relatedSystem = await prisma.relatedSystem.upsert({
      where: { name: "Campus Wi-Fi" },
      update: {},
      create: { name: "Campus Wi-Fi" },
    });

    // 1. Create Requester
    const requester = await prisma.user.upsert({
      where: { email: "queue.requester@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "queue.requester@toktickit.com",
        fullName: "Queue Requester",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
      },
    });
    requesterId = requester.id;

    // 2. Create IT Staff
    const staff = await prisma.user.upsert({
      where: { email: "queue.staff@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "queue.staff@toktickit.com",
        fullName: "Queue IT Staff",
        passwordHash: hashed,
        role: "IT_STAFF",
        isActive: true,
      },
    });
    itStaffId = staff.id;

    // 3. Create Admin
    await prisma.user.upsert({
      where: { email: "queue.admin@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "queue.admin@toktickit.com",
        fullName: "Queue Admin",
        passwordHash: hashed,
        role: "ADMINISTRATOR",
        isActive: true,
      },
    });

    // Obtain tokens
    const reqRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "queue.requester@toktickit.com", password: "Password123!" });
    requesterToken = reqRes.body.token;

    const staffRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "queue.staff@toktickit.com", password: "Password123!" });
    itStaffToken = staffRes.body.token;

    const adminRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "queue.admin@toktickit.com", password: "Password123!" });
    adminToken = adminRes.body.token;

    // Create a batch of sample tickets for queue testing
    await prisma.ticket.upsert({
      where: { ticketNumber: "TKT-2026-880001" },
      update: {
        requesterId,
        ownerId: itStaffId,
        summary: "VPN Connection failure in Library",
        requestedPriority: "HIGH" as Priority,
        itPriority: "CRITICAL" as Priority,
        currentStatus: "In Progress",
      },
      create: {
        ticketNumber: "TKT-2026-880001",
        requesterId,
        ownerId: itStaffId,
        categoryId: category.id,
        relatedSystemId: relatedSystem.id,
        summary: "VPN Connection failure in Library",
        description: "Cannot authenticate to campus VPN from library workstations.",
        requestedPriority: "HIGH" as Priority,
        itPriority: "CRITICAL" as Priority,
        currentStatus: "In Progress",
      },
    });

    await prisma.ticket.upsert({
      where: { ticketNumber: "TKT-2026-880002" },
      update: {
        requesterId,
        ownerId: null,
        summary: "Wi-Fi slow in Dormitory A",
        requestedPriority: "LOW" as Priority,
        itPriority: "LOW" as Priority,
        currentStatus: "New",
      },
      create: {
        ticketNumber: "TKT-2026-880002",
        requesterId,
        ownerId: null,
        categoryId: category.id,
        relatedSystemId: relatedSystem.id,
        summary: "Wi-Fi slow in Dormitory A",
        description: "Bandwidth drops below 1Mbps during evening hours.",
        requestedPriority: "LOW" as Priority,
        itPriority: "LOW" as Priority,
        currentStatus: "New",
      },
    });

    await prisma.ticket.upsert({
      where: { ticketNumber: "TKT-2026-880003" },
      update: {
        requesterId,
        ownerId: itStaffId,
        summary: "Access point reboot required in Building 4",
        requestedPriority: "MEDIUM" as Priority,
        itPriority: "MEDIUM" as Priority,
        currentStatus: "Resolved",
      },
      create: {
        ticketNumber: "TKT-2026-880003",
        requesterId,
        ownerId: itStaffId,
        categoryId: category.id,
        relatedSystemId: relatedSystem.id,
        summary: "Access point reboot required in Building 4",
        description: "Hardware AP needs physical reboot.",
        requestedPriority: "MEDIUM" as Priority,
        itPriority: "MEDIUM" as Priority,
        currentStatus: "Resolved",
      },
    });
  });

  // API-10 / AC-09: Requester forbidden from accessing Staff Queue
  it("API-10 / AC-09: blocks Requester role from accessing GET /api/staff/tickets with HTTP 403", async () => {
    const res = await request(app)
      .get("/api/staff/tickets")
      .set("Authorization", `Bearer ${requesterToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error).toBe("Forbidden");
  });

  // Unauthenticated access blocked
  it("blocks unauthenticated requests with HTTP 401", async () => {
    const res = await request(app).get("/api/staff/tickets");
    expect(res.status).toBe(401);
  });

  // API-12 / AC-09: Staff retrieval, search, filter, and sorting
  it("API-12 / AC-09: allows IT Staff to retrieve paginated tickets with search and filters", async () => {
    // 1. Basic retrieval across all tickets
    const resAll = await request(app)
      .get("/api/staff/tickets")
      .set("Authorization", `Bearer ${itStaffToken}`);

    expect(resAll.status).toBe(200);
    expect(Array.isArray(resAll.body.items)).toBe(true);
    expect(resAll.body.total).toBeGreaterThanOrEqual(3);
    expect(resAll.body.page).toBe(1);
    expect(resAll.body.pageSize).toBe(10);

    // 2. Search by ticket number or summary keyword
    const resSearch = await request(app)
      .get("/api/staff/tickets?search=Library")
      .set("Authorization", `Bearer ${itStaffToken}`);

    expect(resSearch.status).toBe(200);
    expect(resSearch.body.items.length).toBeGreaterThanOrEqual(1);
    expect(resSearch.body.items[0].ticketNumber).toBe("TKT-2026-880001");

    // 3. Filter by status
    const resStatus = await request(app)
      .get("/api/staff/tickets?status=New")
      .set("Authorization", `Bearer ${itStaffToken}`);

    expect(resStatus.status).toBe(200);
    for (const item of resStatus.body.items) {
      expect(item.currentStatus.toLowerCase()).toBe("new");
    }

    // 4. Filter by itPriority
    const resPriority = await request(app)
      .get("/api/staff/tickets?itPriority=CRITICAL")
      .set("Authorization", `Bearer ${itStaffToken}`);

    expect(resPriority.status).toBe(200);
    for (const item of resPriority.body.items) {
      expect(item.itPriority).toBe("CRITICAL");
    }

    // 5. Filter by unassigned owner
    const resUnassigned = await request(app)
      .get("/api/staff/tickets?ownerId=unassigned")
      .set("Authorization", `Bearer ${itStaffToken}`);

    expect(resUnassigned.status).toBe(200);
    for (const item of resUnassigned.body.items) {
      expect(item.owner).toBeNull();
    }

    // 6. Filter by specific owner
    const resAssigned = await request(app)
      .get(`/api/staff/tickets?ownerId=${itStaffId}`)
      .set("Authorization", `Bearer ${itStaffToken}`);

    expect(resAssigned.status).toBe(200);
    for (const item of resAssigned.body.items) {
      expect(item.owner.id).toBe(itStaffId);
    }
  });

  // Admin access permitted
  it("allows Administrator to access GET /api/staff/tickets", async () => {
    const res = await request(app)
      .get("/api/staff/tickets")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.items)).toBe(true);
  });

  // API-13 / AC-09: Pagination behavior & sanitization
  it("API-13 / AC-09: clamps invalid pagination parameters and computes totalPages correctly", async () => {
    // Negative or invalid page clamped to 1
    const resNegative = await request(app)
      .get("/api/staff/tickets?page=-5&pageSize=2")
      .set("Authorization", `Bearer ${itStaffToken}`);

    expect(resNegative.status).toBe(200);
    expect(resNegative.body.page).toBe(1);
    expect(resNegative.body.pageSize).toBe(2);
    expect(resNegative.body.items.length).toBeLessThanOrEqual(2);
    expect(resNegative.body.totalPages).toBeGreaterThanOrEqual(1);

    // Invalid string page clamped to 1
    const resInvalid = await request(app)
      .get("/api/staff/tickets?page=invalid&pageSize=invalid")
      .set("Authorization", `Bearer ${itStaffToken}`);

    expect(resInvalid.status).toBe(200);
    expect(resInvalid.body.page).toBe(1);
    expect(resInvalid.body.pageSize).toBe(10);
  });
});
