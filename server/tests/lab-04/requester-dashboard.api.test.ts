import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { hashPassword } from "../../src/utils/password.js";

describe("Lab 4 Requester Dashboard API (API-10 / AC-09 / FR-10)", () => {
  let requesterTokenA: string;
  let requesterIdA: number;
  let requesterTokenB: string;
  let requesterIdB: number;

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

    // Requester A
    const userA = await prisma.user.upsert({
      where: { email: "dash.requestera@toktickit.com" },
      update: { passwordHash: hashed, isActive: true, mustChangePassword: false },
      create: {
        email: "dash.requestera@toktickit.com",
        fullName: "Dashboard Requester A",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
        mustChangePassword: false,
      },
    });
    requesterIdA = userA.id;

    // Requester B
    const userB = await prisma.user.upsert({
      where: { email: "dash.requesterb@toktickit.com" },
      update: { passwordHash: hashed, isActive: true, mustChangePassword: false },
      create: {
        email: "dash.requesterb@toktickit.com",
        fullName: "Dashboard Requester B",
        passwordHash: hashed,
        role: "REQUESTER",
        isActive: true,
        mustChangePassword: false,
      },
    });
    requesterIdB = userB.id;

    // Login Requester A
    const resA = await request(app)
      .post("/api/auth/login")
      .send({ email: "dash.requestera@toktickit.com", password: "Password123!" });
    requesterTokenA = resA.body.token;

    // Login Requester B
    const resB = await request(app)
      .post("/api/auth/login")
      .send({ email: "dash.requesterb@toktickit.com", password: "Password123!" });
    requesterTokenB = resB.body.token;

    // Clean up past dashboard test tickets for A & B
    await prisma.ticket.deleteMany({
      where: {
        OR: [
          { requesterId: { in: [requesterIdA, requesterIdB] } },
          {
            ticketNumber: {
              in: [
                "TKT-2026-900001",
                "TKT-2026-900002",
                "TKT-2026-900003",
                "TKT-2026-900004",
                "TKT-2026-900005",
              ],
            },
          },
        ],
      },
    });

    // Seed Tickets for Requester A:
    // 1 In Progress, 1 Waiting for Requester, 1 Resolved, 1 Closed
    await prisma.ticket.create({
      data: {
        ticketNumber: "TKT-2026-900001",
        requesterId: requesterIdA,
        categoryId: category.id,
        relatedSystemId: relatedSystem.id,
        summary: "Requester A Ticket 1 - In Progress",
        description: "Diagnosing application latency issues.",
        currentStatus: "In Progress",
        requestedPriority: "HIGH",
      },
    });

    await prisma.ticket.create({
      data: {
        ticketNumber: "TKT-2026-900002",
        requesterId: requesterIdA,
        categoryId: category.id,
        relatedSystemId: relatedSystem.id,
        summary: "Requester A Ticket 2 - Waiting for Requester",
        description: "Need feedback from user regarding screenshot.",
        currentStatus: "Waiting for Requester",
        requestedPriority: "MEDIUM",
      },
    });

    await prisma.ticket.create({
      data: {
        ticketNumber: "TKT-2026-900003",
        requesterId: requesterIdA,
        categoryId: category.id,
        relatedSystemId: relatedSystem.id,
        summary: "Requester A Ticket 3 - Resolved",
        description: "Patched configuration file successfully.",
        currentStatus: "Resolved",
        requestedPriority: "LOW",
      },
    });

    await prisma.ticket.create({
      data: {
        ticketNumber: "TKT-2026-900004",
        requesterId: requesterIdA,
        categoryId: category.id,
        relatedSystemId: relatedSystem.id,
        summary: "Requester A Ticket 4 - Closed",
        description: "Old resolved request officially archived.",
        currentStatus: "Closed",
        requestedPriority: "LOW",
      },
    });

    // Seed Ticket for Requester B:
    // 1 Open ticket
    await prisma.ticket.create({
      data: {
        ticketNumber: "TKT-2026-900005",
        requesterId: requesterIdB,
        categoryId: category.id,
        relatedSystemId: relatedSystem.id,
        summary: "Requester B Ticket 1 - Open",
        description: "Requester B separate isolated ticket.",
        currentStatus: "Open",
        requestedPriority: "MEDIUM",
      },
    });
  });

  it("rejects unauthenticated request with 401 Unauthorized", async () => {
    const res = await request(app).get("/api/dashboard/requester");
    expect(res.status).toBe(401);
  });

  it("API-10 / AC-09: returns authoritative metrics and recent tickets for Requester A", async () => {
    const res = await request(app)
      .get("/api/dashboard/requester")
      .set("Authorization", `Bearer ${requesterTokenA}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("metrics");
    expect(res.body).toHaveProperty("recentTickets");

    const { metrics, recentTickets } = res.body;

    // Requester A has:
    // - 2 openTickets (1 In Progress + 1 Waiting for Requester)
    // - 1 inProgress
    // - 1 waitingForRequester
    // - 1 recentlyResolved
    // - 1 closed
    expect(metrics.openTickets).toBe(2);
    expect(metrics.inProgress).toBe(1);
    expect(metrics.waitingForRequester).toBe(1);
    expect(metrics.recentlyResolved).toBe(1);
    expect(metrics.closed).toBe(1);

    // Recent tickets should list 4 tickets for Requester A
    expect(Array.isArray(recentTickets)).toBe(true);
    expect(recentTickets.length).toBe(4);
    expect(recentTickets[0]).toHaveProperty("ticketNumber");
    expect(recentTickets[0]).toHaveProperty("summary");
    expect(recentTickets[0]).toHaveProperty("currentStatus");
    expect(recentTickets[0]).toHaveProperty("updatedAt");
  });

  it("API-10 / AC-09: strictly isolates data between Requesters (Requester B metrics reflect only B)", async () => {
    const res = await request(app)
      .get("/api/dashboard/requester")
      .set("Authorization", `Bearer ${requesterTokenB}`);

    expect(res.status).toBe(200);
    const { metrics, recentTickets } = res.body;

    // Requester B has only 1 Open ticket
    expect(metrics.openTickets).toBe(1);
    expect(metrics.inProgress).toBe(0);
    expect(metrics.waitingForRequester).toBe(0);
    expect(metrics.recentlyResolved).toBe(0);
    expect(metrics.closed).toBe(0);

    expect(recentTickets.length).toBe(1);
    expect(recentTickets[0].ticketNumber).toBe("TKT-2026-900005");
  });
});
