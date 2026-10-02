import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { hashPassword } from "../../src/utils/password.js";

describe("Sprint 3 Collaboration API: Public Comments vs Internal Notes (API-22, API-23, API-24)", () => {
  let requesterToken: string;
  let otherRequesterToken: string;
  let itStaffToken: string;
  let ticketId: number;

  beforeAll(async () => {
    const prisma = getPrisma();
    const hashed = await hashPassword("Password123!");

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

    // 1. Requester 1 (ticket owner)
    const req1 = await prisma.user.upsert({
      where: { email: "comments.requester1@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "comments.requester1@toktickit.com",
        fullName: "Comments Requester One",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
      },
    });

    // 2. Requester 2 (unrelated user)
    await prisma.user.upsert({
      where: { email: "comments.requester2@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "comments.requester2@toktickit.com",
        fullName: "Comments Requester Two",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
      },
    });

    // 3. IT Staff
    await prisma.user.upsert({
      where: { email: "comments.staff@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "comments.staff@toktickit.com",
        fullName: "Comments IT Staff",
        passwordHash: hashed,
        role: "IT_STAFF",
        isActive: true,
      },
    });

    // Create Ticket for Requester 1
    const tkt = await prisma.ticket.upsert({
      where: { ticketNumber: "TKT-2026-660001" },
      update: { requesterId: req1.id },
      create: {
        ticketNumber: "TKT-2026-660001",
        requesterId: req1.id,
        categoryId: category.id,
        relatedSystemId: relatedSystem.id,
        summary: "Comments and Notes Test Ticket",
        description: "Checking segregation between public comments and internal notes.",
        requestedPriority: "MEDIUM",
        currentStatus: "Open",
      },
    });
    ticketId = tkt.id;

    // Tokens
    const r1 = await request(app)
      .post("/api/auth/login")
      .send({ email: "comments.requester1@toktickit.com", password: "Password123!" });
    requesterToken = r1.body.token;

    const r2 = await request(app)
      .post("/api/auth/login")
      .send({ email: "comments.requester2@toktickit.com", password: "Password123!" });
    otherRequesterToken = r2.body.token;

    const s = await request(app)
      .post("/api/auth/login")
      .send({ email: "comments.staff@toktickit.com", password: "Password123!" });
    itStaffToken = s.body.token;
  });

  // API-22 / AC-06: Public comments creation and retrieval
  it("API-22 / AC-06: allows Requester and IT Staff to post and view Public Comments", async () => {
    // 1. Requester posts a public comment
    const postRes1 = await request(app)
      .post(`/api/tickets/${ticketId}/comments`)
      .set("Authorization", `Bearer ${requesterToken}`)
      .send({ content: "Requester update: Issue still occurs after restarting." });

    expect(postRes1.status).toBe(201);
    expect(postRes1.body.content).toBe("Requester update: Issue still occurs after restarting.");
    expect(postRes1.body.author.role).toBe("REQUESTER");

    // 2. IT Staff posts a public response
    const postRes2 = await request(app)
      .post(`/api/tickets/${ticketId}/comments`)
      .set("Authorization", `Bearer ${itStaffToken}`)
      .send({ content: "IT Staff response: We are checking the server logs." });

    expect(postRes2.status).toBe(201);
    expect(postRes2.body.author.role).toBe("IT_STAFF");

    // 3. Requester retrieves all public comments
    const getRes = await request(app)
      .get(`/api/tickets/${ticketId}/comments`)
      .set("Authorization", `Bearer ${requesterToken}`);

    expect(getRes.status).toBe(200);
    expect(Array.isArray(getRes.body)).toBe(true);
    expect(getRes.body.length).toBeGreaterThanOrEqual(2);
  });

  // Unrelated requester blocked from reading/posting comments on another's ticket
  it("blocks unrelated Requester from viewing or posting comments on a ticket they do not own", async () => {
    const postRes = await request(app)
      .post(`/api/tickets/${ticketId}/comments`)
      .set("Authorization", `Bearer ${otherRequesterToken}`)
      .send({ content: "Intruder comment" });

    expect(postRes.status).toBe(403);

    const getRes = await request(app)
      .get(`/api/tickets/${ticketId}/comments`)
      .set("Authorization", `Bearer ${otherRequesterToken}`);

    expect(getRes.status).toBe(403);
  });

  // Reject empty / whitespace comments
  it("rejects empty or whitespace-only public comments with HTTP 400", async () => {
    const res = await request(app)
      .post(`/api/tickets/${ticketId}/comments`)
      .set("Authorization", `Bearer ${requesterToken}`)
      .send({ content: "   " });

    expect(res.status).toBe(400);
  });

  // API-23 / AC-14: Internal notes created and fetched by IT Staff
  it("API-23 / AC-14: allows IT Staff to create and fetch private Internal Notes", async () => {
    const postRes = await request(app)
      .post(`/api/tickets/${ticketId}/notes`)
      .set("Authorization", `Bearer ${itStaffToken}`)
      .send({ content: "Internal Note: User has legacy hardware model 440-X. Do not disclose." });

    expect(postRes.status).toBe(201);
    expect(postRes.body.content).toContain("Internal Note: User has legacy hardware");
    expect(postRes.body.author.role).toBe("IT_STAFF");

    const getRes = await request(app)
      .get(`/api/tickets/${ticketId}/notes`)
      .set("Authorization", `Bearer ${itStaffToken}`);

    expect(getRes.status).toBe(200);
    expect(Array.isArray(getRes.body)).toBe(true);
    expect(getRes.body.length).toBeGreaterThanOrEqual(1);
    expect(getRes.body[0].content).toContain("Internal Note: User has legacy hardware");
  });

  // API-24 / AC-08: Requester blocked from reading or creating Internal Notes
  it("API-24 / AC-08: blocks Requester from reading or creating Internal Notes with HTTP 403", async () => {
    // Attempt to create internal note as Requester
    const postRes = await request(app)
      .post(`/api/tickets/${ticketId}/notes`)
      .set("Authorization", `Bearer ${requesterToken}`)
      .send({ content: "Requester trying to post note" });

    expect(postRes.status).toBe(403);

    // Attempt to read internal notes as Requester
    const getRes = await request(app)
      .get(`/api/tickets/${ticketId}/notes`)
      .set("Authorization", `Bearer ${requesterToken}`);

    expect(getRes.status).toBe(403);
  });
});
