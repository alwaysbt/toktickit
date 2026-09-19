import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { hashPassword } from "../../src/utils/password.js";

describe("Sprint 3 Authorization & Requester Security (API-08 to API-11 / AC-05)", () => {
  let tokenRequesterA: string;
  let tokenRequesterB: string;
  let userAId: number;
  let userBId: number;
  let ticketAId: number;

  beforeAll(async () => {
    const prisma = getPrisma();
    const hashed = await hashPassword("Password123!");

    // Ensure categories and related systems exist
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

    // Create Requester A
    const userA = await prisma.user.upsert({
      where: { email: "requester.a@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "requester.a@toktickit.com",
        fullName: "Requester Alpha",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
      },
    });
    userAId = userA.id;

    // Create Requester B
    const userB = await prisma.user.upsert({
      where: { email: "requester.b@toktickit.com" },
      update: { passwordHash: hashed, isActive: true },
      create: {
        email: "requester.b@toktickit.com",
        fullName: "Requester Beta",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
      },
    });
    userBId = userB.id;

    // Create Ticket for Requester A
    const ticketA = await prisma.ticket.upsert({
      where: { ticketNumber: "TKT-2026-990001" },
      update: { requesterId: userAId },
      create: {
        ticketNumber: "TKT-2026-990001",
        requesterId: userAId,
        categoryId: category.id,
        relatedSystemId: relatedSystem.id,
        summary: "User A Private Issue",
        description: "Confidential ticket description for Requester A.",
        requestedPriority: "MEDIUM",
        currentStatus: "New",
      },
    });
    ticketAId = ticketA.id;

    // Obtain tokens
    const resA = await request(app)
      .post("/api/auth/login")
      .send({ email: "requester.a@toktickit.com", password: "Password123!" });
    tokenRequesterA = resA.body.token;

    const resB = await request(app)
      .post("/api/auth/login")
      .send({ email: "requester.b@toktickit.com", password: "Password123!" });
    tokenRequesterB = resB.body.token;
  });

  // API-08 / AC-05: Authenticated identity overrides client-supplied requesterId
  it("API-08 / AC-05: ignores client-supplied requesterId parameter and filters by authenticated identity", async () => {
    // Requester B queries tickets but tries to pass requesterId=userAId
    const res = await request(app)
      .get(`/api/tickets?requesterId=${userAId}`)
      .set("Authorization", `Bearer ${tokenRequesterB}`);

    expect(res.status).toBe(200);
    // Should NOT return User A's tickets!
    const ticketNumbers = res.body.data.map((t: { ticketNumber: string }) => t.ticketNumber);
    expect(ticketNumbers).not.toContain("TKT-2026-990001");
  });

  // API-09 / AC-05: Cross-requester ticket inspection blocked
  it("API-09 / AC-05: blocks Requester B from viewing Requester A's ticket detail with HTTP 403", async () => {
    const res = await request(app)
      .get(`/api/tickets/${ticketAId}`)
      .set("Authorization", `Bearer ${tokenRequesterB}`);

    expect(res.status).toBe(403);
    expect(res.body.error).toBe("Forbidden");
  });

  // Owner can view their own ticket
  it("allows Requester A to view their own ticket detail with HTTP 200", async () => {
    const res = await request(app)
      .get(`/api/tickets/${ticketAId}`)
      .set("Authorization", `Bearer ${tokenRequesterA}`);

    expect(res.status).toBe(200);
    expect(res.body.ticketNumber).toBe("TKT-2026-990001");
  });
});
