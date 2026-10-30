import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { hashPassword } from "../../src/utils/password.js";

describe("Lab 4 Actions Taken API: CRUD & Authorization (API-01 to API-05)", () => {
  let requesterToken: string;
  let otherRequesterToken: string;
  let itStaffToken: string;
  let secondStaffToken: string;
  let adminToken: string;
  let ticketId: number;
  let staffUserId: number;

  beforeAll(async () => {
    const prisma = getPrisma();
    const hashed = await hashPassword("Password123!");

    const category = await prisma.category.upsert({
      where: { name: "Hardware" },
      update: {},
      create: { name: "Hardware" },
    });

    const relatedSystem = await prisma.relatedSystem.upsert({
      where: { name: "Corporate Laptop" },
      update: {},
      create: { name: "Corporate Laptop" },
    });

    // 1. Ticket Owner Requester
    const req1 = await prisma.user.upsert({
      where: { email: "action.requester1@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "action.requester1@toktickit.com",
        fullName: "Action Requester One",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
      },
    });

    // 2. Unrelated Requester
    await prisma.user.upsert({
      where: { email: "action.requester2@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "action.requester2@toktickit.com",
        fullName: "Action Requester Two",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
      },
    });

    // 3. Primary IT Staff
    const staff1 = await prisma.user.upsert({
      where: { email: "action.staff1@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "action.staff1@toktickit.com",
        fullName: "Action IT Staff One",
        passwordHash: hashed,
        role: "IT_STAFF",
        isActive: true,
      },
    });
    staffUserId = staff1.id;

    // 4. Secondary IT Staff
    await prisma.user.upsert({
      where: { email: "action.staff2@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "action.staff2@toktickit.com",
        fullName: "Action IT Staff Two",
        passwordHash: hashed,
        role: "IT_STAFF",
        isActive: true,
      },
    });

    // 5. Administrator
    await prisma.user.upsert({
      where: { email: "action.admin@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "action.admin@toktickit.com",
        fullName: "Action Administrator",
        passwordHash: hashed,
        role: "ADMINISTRATOR",
        isActive: true,
      },
    });

    // Create Test Ticket
    const tkt = await prisma.ticket.upsert({
      where: { ticketNumber: "TKT-2026-440001" },
      update: { requesterId: req1.id, ownerId: staff1.id },
      create: {
        ticketNumber: "TKT-2026-440001",
        requesterId: req1.id,
        ownerId: staff1.id,
        categoryId: category.id,
        relatedSystemId: relatedSystem.id,
        summary: "Actions Taken Test Ticket",
        description: "Testing parent-child Actions Taken lifecycle and authorization.",
        requestedPriority: "MEDIUM",
        itPriority: "HIGH",
        currentStatus: "In Progress",
      },
    });
    ticketId = tkt.id;

    // Acquire tokens
    const r1 = await request(app)
      .post("/api/auth/login")
      .send({ email: "action.requester1@toktickit.com", password: "Password123!" });
    requesterToken = r1.body.token;

    const r2 = await request(app)
      .post("/api/auth/login")
      .send({ email: "action.requester2@toktickit.com", password: "Password123!" });
    otherRequesterToken = r2.body.token;

    const s1 = await request(app)
      .post("/api/auth/login")
      .send({ email: "action.staff1@toktickit.com", password: "Password123!" });
    itStaffToken = s1.body.token;

    const s2 = await request(app)
      .post("/api/auth/login")
      .send({ email: "action.staff2@toktickit.com", password: "Password123!" });
    secondStaffToken = s2.body.token;

    const a = await request(app)
      .post("/api/auth/login")
      .send({ email: "action.admin@toktickit.com", password: "Password123!" });
    adminToken = a.body.token;
  });

  // API-01 / AC-01: Create valid Action Taken by IT Staff
  it("API-01 / AC-01: allows IT Staff to create valid Action Taken with auto-bound actor", async () => {
    const res = await request(app)
      .post(`/api/tickets/${ticketId}/actions-taken`)
      .set("Authorization", `Bearer ${itStaffToken}`)
      .send({
        actionDescription: "Replaced faulty battery module with OEM-5590 unit.",
        result: "Battery diagnostics passed. Charge retention holding steady at 100%.",
        followUpRequired: false,
        attachmentNotes: "battery_test_pass.pdf",
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    expect(res.body.ticketId).toBe(ticketId);
    expect(res.body.actionDescription).toBe("Replaced faulty battery module with OEM-5590 unit.");
    expect(res.body.result).toContain("Battery diagnostics passed");
    expect(res.body.followUpRequired).toBe(false);
    expect(res.body.performedBy.id).toBe(staffUserId);
    expect(res.body.performedBy.fullName).toBe("Action IT Staff One");
  });

  // API-02 / AC-02: Follow-up validation (followUpNote mandatory if followUpRequired is true)
  it("API-02 / AC-02: rejects creation when followUpRequired is true but followUpNote is missing", async () => {
    const res = await request(app)
      .post(`/api/tickets/${ticketId}/actions-taken`)
      .set("Authorization", `Bearer ${itStaffToken}`)
      .send({
        actionDescription: "Performed initial diagnostic on motherboard VRM.",
        result: "Thermal throttling detected during stress test.",
        followUpRequired: true,
        // followUpNote intentionally missing
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("ValidationError");
    expect(JSON.stringify(res.body.details)).toContain("followUpNote");
  });

  // API-02b / AC-02: Succeeds when followUpRequired is true and followUpNote is provided
  it("API-02b / AC-02: succeeds when followUpRequired is true and followUpNote is valid", async () => {
    const res = await request(app)
      .post(`/api/tickets/${ticketId}/actions-taken`)
      .set("Authorization", `Bearer ${itStaffToken}`)
      .send({
        actionDescription: "Applied thermal paste and replaced heatsink fans.",
        result: "CPU temperatures dropped from 95C to 48C under load.",
        followUpRequired: true,
        followUpNote: "Check system stability after 24 hours of user operation.",
      });

    expect(res.status).toBe(201);
    expect(res.body.followUpRequired).toBe(true);
    expect(res.body.followUpNote).toBe("Check system stability after 24 hours of user operation.");
  });

  // API-03 / AC-03: Requester write blocked
  it("API-03 / AC-03: returns 403 Forbidden when a Requester attempts to create Action Taken", async () => {
    const res = await request(app)
      .post(`/api/tickets/${ticketId}/actions-taken`)
      .set("Authorization", `Bearer ${requesterToken}`)
      .send({
        actionDescription: "Requester tried to log an action directly.",
        result: "Should be blocked.",
      });

    expect(res.status).toBe(403);
  });

  // API-04 / AC-04: Requester fetches Actions Taken for owned ticket
  it("API-04 / AC-04: allows Requester to view Actions Taken for tickets they own", async () => {
    const res = await request(app)
      .get(`/api/tickets/${ticketId}/actions-taken`)
      .set("Authorization", `Bearer ${requesterToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(2);
    expect(res.body[0]).toHaveProperty("actionDescription");
    expect(res.body[0]).toHaveProperty("performedBy");
  });

  // API-05 / AC-04: Requester fetches Actions Taken for unowned ticket
  it("API-05 / AC-04: returns 403 Forbidden when Requester attempts to view Actions Taken on someone else's ticket", async () => {
    const res = await request(app)
      .get(`/api/tickets/${ticketId}/actions-taken`)
      .set("Authorization", `Bearer ${otherRequesterToken}`);

    expect(res.status).toBe(403);
    expect(res.body.message).toContain("Access denied");
  });

  // Collaborative Action: Another IT Staff member can also record an Action Taken (BR-02)
  it("allows a second IT Staff member to record an Action Taken on the same ticket (BR-02)", async () => {
    const res = await request(app)
      .post(`/api/tickets/${ticketId}/actions-taken`)
      .set("Authorization", `Bearer ${secondStaffToken}`)
      .send({
        actionDescription: "Second staff member assisted with BIOS firmware flash to v1.14.",
        result: "BIOS successfully flashed. All power management settings verified.",
        followUpRequired: false,
      });

    expect(res.status).toBe(201);
    expect(res.body.performedBy.fullName).toBe("Action IT Staff Two");
  });

  // Edit Action Taken: Author can update their action
  it("allows original author or Administrator to update an Action Taken", async () => {
    // 1. Create an action
    const created = await request(app)
      .post(`/api/tickets/${ticketId}/actions-taken`)
      .set("Authorization", `Bearer ${itStaffToken}`)
      .send({
        actionDescription: "Original description before revision.",
        result: "Original result.",
        followUpRequired: false,
      });

    const actionId = created.body.id;

    // 2. Author updates
    const updateRes = await request(app)
      .put(`/api/tickets/${ticketId}/actions-taken/${actionId}`)
      .set("Authorization", `Bearer ${itStaffToken}`)
      .send({
        actionDescription: "Updated description after detailed diagnostics.",
        result: "Updated confirmed result.",
        followUpRequired: true,
        followUpNote: "Follow up with user next Monday.",
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.actionDescription).toBe("Updated description after detailed diagnostics.");
    expect(updateRes.body.followUpRequired).toBe(true);
    expect(updateRes.body.followUpNote).toBe("Follow up with user next Monday.");

    // 3. Different IT Staff cannot edit (403)
    const forbiddenRes = await request(app)
      .put(`/api/tickets/${ticketId}/actions-taken/${actionId}`)
      .set("Authorization", `Bearer ${secondStaffToken}`)
      .send({
        actionDescription: "Unauthorized modification attempt.",
        result: "Should fail.",
      });

    expect(forbiddenRes.status).toBe(403);

    // 4. Administrator CAN edit any action
    const adminEditRes = await request(app)
      .put(`/api/tickets/${ticketId}/actions-taken/${actionId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        actionDescription: "Administrator reviewed and refined action note.",
        result: "Approved outcome verified by team lead.",
        followUpRequired: false,
      });

    expect(adminEditRes.status).toBe(200);
    expect(adminEditRes.body.actionDescription).toContain("Administrator reviewed");
  });

  // Validation: Short description (<5 chars) returns 400
  it("rejects action description shorter than 5 characters", async () => {
    const res = await request(app)
      .post(`/api/tickets/${ticketId}/actions-taken`)
      .set("Authorization", `Bearer ${itStaffToken}`)
      .send({
        actionDescription: "Fix", // only 3 chars
        result: "Done",
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("ValidationError");
  });
});
