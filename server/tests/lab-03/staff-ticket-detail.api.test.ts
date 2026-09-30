import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { hashPassword } from "../../src/utils/password.js";
import type { Priority } from "@prisma/client";

describe("Sprint 3 IT Staff Ticket Operations & Workflow API (API-14 to API-21)", () => {
  let requesterToken: string;
  let itStaffToken1: string;
  let itStaffToken2: string;
  let requesterId: number;
  let itStaff1Id: number;
  let itStaff2Id: number;
  let inactiveStaffId: number;
  let testTicketId: number;

  beforeAll(async () => {
    const prisma = getPrisma();
    const hashed = await hashPassword("Password123!");

    // Reference data
    const category = await prisma.category.upsert({
      where: { name: "Software" },
      update: {},
      create: { name: "Software" },
    });

    const relatedSystem = await prisma.relatedSystem.upsert({
      where: { name: "Email" },
      update: {},
      create: { name: "Email" },
    });

    // 1. Requester
    const requester = await prisma.user.upsert({
      where: { email: "ops.requester@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "ops.requester@toktickit.com",
        fullName: "Ops Requester",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
      },
    });
    requesterId = requester.id;

    // 2. Active IT Staff 1
    const staff1 = await prisma.user.upsert({
      where: { email: "ops.staff1@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "ops.staff1@toktickit.com",
        fullName: "Ops Staff One",
        passwordHash: hashed,
        role: "IT_STAFF",
        isActive: true,
      },
    });
    itStaff1Id = staff1.id;

    // 3. Active IT Staff 2
    const staff2 = await prisma.user.upsert({
      where: { email: "ops.staff2@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "ops.staff2@toktickit.com",
        fullName: "Ops Staff Two",
        passwordHash: hashed,
        role: "IT_STAFF",
        isActive: true,
      },
    });
    itStaff2Id = staff2.id;

    // 4. Inactive IT Staff
    const inactiveStaff = await prisma.user.upsert({
      where: { email: "ops.inactivestaff@toktickit.com" },
      update: { passwordHash: hashed, isActive: false },
      create: {
        email: "ops.inactivestaff@toktickit.com",
        fullName: "Ops Inactive Staff",
        passwordHash: hashed,
        role: "IT_STAFF",
        isActive: false,
      },
    });
    inactiveStaffId = inactiveStaff.id;

    // Tokens
    const reqRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "ops.requester@toktickit.com", password: "Password123!" });
    requesterToken = reqRes.body.token;

    const staff1Res = await request(app)
      .post("/api/auth/login")
      .send({ email: "ops.staff1@toktickit.com", password: "Password123!" });
    itStaffToken1 = staff1Res.body.token;

    const staff2Res = await request(app)
      .post("/api/auth/login")
      .send({ email: "ops.staff2@toktickit.com", password: "Password123!" });
    itStaffToken2 = staff2Res.body.token;

    // Base Ticket for operations
    const tkt = await prisma.ticket.upsert({
      where: { ticketNumber: "TKT-2026-770001" },
      update: {
        requesterId,
        ownerId: null,
        requestedPriority: "MEDIUM" as Priority,
        itPriority: "MEDIUM" as Priority,
        currentStatus: "New",
        requesterResolved: false,
      },
      create: {
        ticketNumber: "TKT-2026-770001",
        requesterId,
        ownerId: null,
        categoryId: category.id,
        relatedSystemId: relatedSystem.id,
        summary: "Operations Test Ticket",
        description: "Testing staff ticket detail and operational updates.",
        requestedPriority: "MEDIUM" as Priority,
        itPriority: "MEDIUM" as Priority,
        currentStatus: "New",
        requesterResolved: false,
      },
    });
    testTicketId = tkt.id;
  });

  // API-14 / AC-09: Staff fetches single ticket detail
  it("API-14: allows IT Staff to fetch single ticket detail with all operational relationships", async () => {
    const res = await request(app)
      .get(`/api/staff/tickets/${testTicketId}`)
      .set("Authorization", `Bearer ${itStaffToken1}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(testTicketId);
    expect(res.body.ticketNumber).toBe("TKT-2026-770001");
    expect(res.body.requester.id).toBe(requesterId);
    expect(res.body.category).toBeDefined();
    expect(Array.isArray(res.body.attachments)).toBe(true);
    expect(Array.isArray(res.body.publicComments)).toBe(true);
    expect(Array.isArray(res.body.internalNotes)).toBe(true);
  });

  it("blocks Requester from accessing GET /api/staff/tickets/:id with HTTP 403", async () => {
    const res = await request(app)
      .get(`/api/staff/tickets/${testTicketId}`)
      .set("Authorization", `Bearer ${requesterToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error).toBe("Forbidden");
  });

  // API-15 / AC-10: IT Staff claims ticket ownership
  it("API-15 / AC-10: allows IT Staff to claim ticket ownership", async () => {
    const res = await request(app)
      .patch(`/api/staff/tickets/${testTicketId}/ownership`)
      .set("Authorization", `Bearer ${itStaffToken1}`)
      .send({ claim: true });

    expect(res.status).toBe(200);
    expect(res.body.ownerId).toBe(itStaff1Id);
    expect(res.body.owner.id).toBe(itStaff1Id);
  });

  // API-16 / AC-11: IT Staff reassigns ticket to another active IT Staff
  it("API-16 / AC-11: allows IT Staff to reassign ticket to another active staff member", async () => {
    const res = await request(app)
      .patch(`/api/staff/tickets/${testTicketId}/ownership`)
      .set("Authorization", `Bearer ${itStaffToken1}`)
      .send({ ownerId: itStaff2Id });

    expect(res.status).toBe(200);
    expect(res.body.ownerId).toBe(itStaff2Id);
    expect(res.body.owner.id).toBe(itStaff2Id);
  });

  // API-17 / AC-11: Reassigning to Requester or Inactive user rejected with HTTP 400
  it("API-17 / AC-11: rejects reassigning ticket to a Requester user with HTTP 400", async () => {
    const res = await request(app)
      .patch(`/api/staff/tickets/${testTicketId}/ownership`)
      .set("Authorization", `Bearer ${itStaffToken1}`)
      .send({ ownerId: requesterId });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("BadRequest");
  });

  it("API-17 / AC-11: rejects reassigning ticket to an inactive staff user with HTTP 400", async () => {
    const res = await request(app)
      .patch(`/api/staff/tickets/${testTicketId}/ownership`)
      .set("Authorization", `Bearer ${itStaffToken1}`)
      .send({ ownerId: inactiveStaffId });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("BadRequest");
  });

  // API-18 / AC-12: Update IT Priority without altering requestedPriority
  it("API-18 / AC-12: allows IT Staff to update itPriority while requestedPriority remains unchanged", async () => {
    const res = await request(app)
      .patch(`/api/staff/tickets/${testTicketId}/priority`)
      .set("Authorization", `Bearer ${itStaffToken1}`)
      .send({ itPriority: "CRITICAL" });

    expect(res.status).toBe(200);
    expect(res.body.itPriority).toBe("CRITICAL");
    expect(res.body.requestedPriority).toBe("MEDIUM");
  });

  // API-19 & API-20 / AC-13: Status transition workflow
  it("API-20 / AC-13: rejects illegal status transitions (e.g. New -> Closed) with HTTP 400", async () => {
    // Current status is "New"
    const res = await request(app)
      .patch(`/api/staff/tickets/${testTicketId}/status`)
      .set("Authorization", `Bearer ${itStaffToken1}`)
      .send({ currentStatus: "Closed" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("IllegalStatusTransition");
  });

  it("API-19 / AC-13: advances ticket status through permitted transitions (New -> Open -> In Progress)", async () => {
    // 1. New -> Open
    const res1 = await request(app)
      .patch(`/api/staff/tickets/${testTicketId}/status`)
      .set("Authorization", `Bearer ${itStaffToken1}`)
      .send({ currentStatus: "Open" });

    expect(res1.status).toBe(200);
    expect(res1.body.currentStatus).toBe("Open");

    // 2. Open -> In Progress
    const res2 = await request(app)
      .patch(`/api/staff/tickets/${testTicketId}/status`)
      .set("Authorization", `Bearer ${itStaffToken1}`)
      .send({ currentStatus: "In Progress" });

    expect(res2.status).toBe(200);
    expect(res2.body.currentStatus).toBe("In Progress");
  });

  // API-21 / AC-07: Requester indicates problem resolved
  it("API-21 / AC-07: allows Requester to indicate issue is resolved without changing status to Closed", async () => {
    const res = await request(app)
      .patch(`/api/tickets/${testTicketId}/resolve-intent`)
      .set("Authorization", `Bearer ${requesterToken}`);

    expect(res.status).toBe(200);
    expect(res.body.requesterResolved).toBe(true);

    // Verify ticket status is still In Progress
    const verifyRes = await request(app)
      .get(`/api/staff/tickets/${testTicketId}`)
      .set("Authorization", `Bearer ${itStaffToken1}`);

    expect(verifyRes.body.requesterResolved).toBe(true);
    expect(verifyRes.body.currentStatus).toBe("In Progress");
  });
});
