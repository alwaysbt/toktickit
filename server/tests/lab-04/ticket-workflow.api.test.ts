import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { hashPassword } from "../../src/utils/password.js";

describe("Lab 4 Ticket Workflow & Resolution Gate API (API-06 to API-09)", () => {
  let requesterToken: string;
  let otherRequesterToken: string;
  let itStaffToken: string;
  let adminToken: string;
  let ticketId: number;

  beforeAll(async () => {
    const prisma = getPrisma();
    const hashed = await hashPassword("Password123!");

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

    // Requester
    const req1 = await prisma.user.upsert({
      where: { email: "workflow.requester1@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "workflow.requester1@toktickit.com",
        fullName: "Workflow Requester One",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
      },
    });

    // Other Requester
    await prisma.user.upsert({
      where: { email: "workflow.requester2@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "workflow.requester2@toktickit.com",
        fullName: "Workflow Requester Two",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
      },
    });

    // Staff
    const staff = await prisma.user.upsert({
      where: { email: "workflow.staff@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "workflow.staff@toktickit.com",
        fullName: "Workflow IT Staff",
        passwordHash: hashed,
        role: "IT_STAFF",
        isActive: true,
      },
    });

    // Admin
    await prisma.user.upsert({
      where: { email: "workflow.admin@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "workflow.admin@toktickit.com",
        fullName: "Workflow Administrator",
        passwordHash: hashed,
        role: "ADMINISTRATOR",
        isActive: true,
      },
    });

    // Create Test Ticket in "Open" status
    const tkt = await prisma.ticket.upsert({
      where: { ticketNumber: "TKT-2026-440002" },
      update: { requesterId: req1.id, ownerId: staff.id, currentStatus: "Open", requesterResolved: false },
      create: {
        ticketNumber: "TKT-2026-440002",
        requesterId: req1.id,
        ownerId: staff.id,
        categoryId: category.id,
        relatedSystemId: relatedSystem.id,
        summary: "Workflow Test Ticket",
        description: "Testing status transitions, resolution gate, and concurrency protection.",
        requestedPriority: "HIGH",
        itPriority: "HIGH",
        currentStatus: "Open",
        requesterResolved: false,
      },
    });
    ticketId = tkt.id;

    // Tokens
    const r1 = await request(app)
      .post("/api/auth/login")
      .send({ email: "workflow.requester1@toktickit.com", password: "Password123!" });
    requesterToken = r1.body.token;

    const r2 = await request(app)
      .post("/api/auth/login")
      .send({ email: "workflow.requester2@toktickit.com", password: "Password123!" });
    otherRequesterToken = r2.body.token;

    const s = await request(app)
      .post("/api/auth/login")
      .send({ email: "workflow.staff@toktickit.com", password: "Password123!" });
    itStaffToken = s.body.token;

    const a = await request(app)
      .post("/api/auth/login")
      .send({ email: "workflow.admin@toktickit.com", password: "Password123!" });
    adminToken = a.body.token;
  });

  // API-06 / AC-05: Valid status transition Open -> In Progress
  it("API-06 / AC-05: allows IT Staff to perform valid status transition Open -> In Progress", async () => {
    const res = await request(app)
      .patch(`/api/staff/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${itStaffToken}`)
      .send({ currentStatus: "In Progress" });

    expect(res.status).toBe(200);
    expect(res.body.currentStatus).toBe("In Progress");
    expect(res.body).toHaveProperty("updatedAt");
  });

  // API-07 / AC-06: Invalid status transition In Progress -> Open (or New -> Closed) rejected
  it("API-07 / AC-06: rejects invalid status transition with 400 Bad Request", async () => {
    // Current status is now "In Progress"; jumping backwards to "New" or "Open" is not permitted
    const res = await request(app)
      .patch(`/api/staff/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${itStaffToken}`)
      .send({ currentStatus: "New" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("IllegalStatusTransition");
    expect(res.body.message).toContain("not permitted");
  });

  // API-08 / AC-07: Resolution Gate (requesterResolved = true, currentStatus remains unchanged)
  it("API-08 / AC-07: Requester advisory resolution records feedback without changing ticket status", async () => {
    const res = await request(app)
      .post(`/api/tickets/${ticketId}/requester-resolve`)
      .set("Authorization", `Bearer ${requesterToken}`);

    expect(res.status).toBe(200);
    expect(res.body.requesterResolved).toBe(true);
    expect(res.body.currentStatus).toBe("In Progress"); // Crucial: Status remains In Progress!

    // Verify in database directly
    const prisma = getPrisma();
    const inDb = await prisma.ticket.findUnique({ where: { id: ticketId } });
    expect(inDb?.requesterResolved).toBe(true);
    expect(inDb?.currentStatus).toBe("In Progress");
  });

  // Requester cannot mark resolution on another user's ticket
  it("rejects requester-resolve on unowned tickets with 403 Forbidden", async () => {
    const res = await request(app)
      .post(`/api/tickets/${ticketId}/requester-resolve`)
      .set("Authorization", `Bearer ${otherRequesterToken}`);

    expect(res.status).toBe(403);
  });

  // Requester cannot directly transition ticket status
  it("returns 403 Forbidden when a Requester attempts direct status transition", async () => {
    const res = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${requesterToken}`)
      .send({ currentStatus: "Resolved" });

    expect(res.status).toBe(403);
  });

  // API-09 / AC-08: Stale update concurrency conflict (409 Conflict)
  it("API-09 / AC-08: detects stale updates and returns 409 Conflict when expectedUpdatedAt does not match", async () => {
    const staleTimestamp = "2020-01-01T00:00:00.000Z";

    const res = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${itStaffToken}`)
      .send({
        currentStatus: "Resolved",
        expectedUpdatedAt: staleTimestamp,
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("Conflict");
    expect(res.body.message).toContain("modified by another user");
  });

  // IT Staff formally transitions ticket to Resolved using correct expectedUpdatedAt
  it("succeeds when expectedUpdatedAt matches current database timestamp", async () => {
    const prisma = getPrisma();
    const currentTicket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    expect(currentTicket).not.toBeNull();

    const res = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${itStaffToken}`)
      .send({
        currentStatus: "Resolved",
        expectedUpdatedAt: currentTicket!.updatedAt.toISOString(),
      });

    expect(res.status).toBe(200);
    expect(res.body.currentStatus).toBe("Resolved");
  });

  // Role restriction on Reopen: Closed -> Reopened requires ADMINISTRATOR role (BR-07)
  it("enforces Administrator role check for reopening a Closed ticket (BR-07)", async () => {
    // 1. Transition Resolved -> Closed
    await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${itStaffToken}`)
      .send({ currentStatus: "Closed" });

    // 2. IT Staff attempts Closed -> Reopened (should fail with 403)
    const staffReopenRes = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${itStaffToken}`)
      .send({ currentStatus: "Reopened" });

    expect(staffReopenRes.status).toBe(403);
    expect(staffReopenRes.body.message).toContain("Administrators");

    // 3. Administrator attempts Closed -> Reopened (should succeed with 200)
    const adminReopenRes = await request(app)
      .patch(`/api/tickets/${ticketId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ currentStatus: "Reopened" });

    expect(adminReopenRes.status).toBe(200);
    expect(adminReopenRes.body.currentStatus).toBe("Reopened");
  });
});
