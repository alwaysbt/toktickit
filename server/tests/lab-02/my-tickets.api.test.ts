import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";

describe("My Tickets API (Issue 4 — API-05, API-06)", () => {
  let requesterAId: number;
  let requesterBId: number;
  let categoryHardwareId: number;
  let categorySoftwareId: number;
  let systemLaptopId: number;
  let systemWifiId: number;

  beforeAll(async () => {
    const prisma = getPrisma();

    // Fetch active test users
    const users = await prisma.requesterUser.findMany({ where: { isActive: true }, take: 2 });
    requesterAId = users[0].id;
    requesterBId = users[1].id;

    const cats = await prisma.category.findMany();
    categoryHardwareId = cats.find((c) => c.name === "Hardware")?.id || cats[0].id;
    categorySoftwareId = cats.find((c) => c.name === "Software")?.id || cats[1].id;

    const systems = await prisma.relatedSystem.findMany();
    systemLaptopId = systems.find((s) => s.name.includes("Laptop"))?.id || systems[0].id;
    systemWifiId = systems.find((s) => s.name.includes("Wi-Fi"))?.id || systems[1].id;

    // Clean up test tickets
    await prisma.ticket.deleteMany({
      where: {
        ticketNumber: {
          in: ["TKT-2026-900001", "TKT-2026-900002", "TKT-2026-900003"],
        },
      },
    });

    // Seed test tickets for Requester A
    await prisma.ticket.createMany({
      data: [
        {
          ticketNumber: "TKT-2026-900001",
          requesterId: requesterAId,
          categoryId: categoryHardwareId,
          relatedSystemId: systemLaptopId,
          requestedPriority: "HIGH",
          currentStatus: "New",
          summary: "UniqueAlpha Requester A Laptop Issue",
          description: "Battery problem on corporate laptop device.",
        },
        {
          ticketNumber: "TKT-2026-900002",
          requesterId: requesterAId,
          categoryId: categorySoftwareId,
          relatedSystemId: systemWifiId,
          requestedPriority: "LOW",
          currentStatus: "In Progress",
          summary: "UniqueBeta Requester A VPN configuration",
          description: "Cannot connect to campus VPN network from home.",
        },
      ],
    });

    // Seed test ticket for Requester B
    await prisma.ticket.createMany({
      data: [
        {
          ticketNumber: "TKT-2026-900003",
          requesterId: requesterBId,
          categoryId: categorySoftwareId,
          relatedSystemId: systemWifiId,
          requestedPriority: "CRITICAL",
          currentStatus: "New",
          summary: "UniqueGamma Requester B Email Server Down",
          description: "Cannot send or receive critical departmental emails.",
        },
      ],
    });
  });

  it("API-05 / AC-06: returns only tickets owned by Requester A (Strict Data Isolation)", async () => {
    const res = await request(app)
      .get(`/api/tickets?requesterId=${requesterAId}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("data");
    expect(res.body).toHaveProperty("pagination");
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(2);

    // All returned tickets must strictly belong to Requester A
    res.body.data.forEach((ticket: { requesterId: number; ticketNumber: string }) => {
      expect(ticket.requesterId).toBe(requesterAId);
      expect(ticket.ticketNumber).not.toBe("TKT-2026-900003");
    });
  });

  it("API-06 / AC-07: searches tickets by summary keyword or ticket number", async () => {
    const res = await request(app)
      .get(`/api/tickets?requesterId=${requesterAId}&search=UniqueAlpha`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].summary).toContain("UniqueAlpha");
  });

  it("filters tickets by priority and category", async () => {
    const res = await request(app)
      .get(`/api/tickets?requesterId=${requesterAId}&requestedPriority=LOW&categoryId=${categorySoftwareId}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    res.body.data.forEach((ticket: { requestedPriority: string; category: { id: number } }) => {
      expect(ticket.requestedPriority).toBe("LOW");
      expect(ticket.category.id).toBe(categorySoftwareId);
    });
  });

  it("returns pagination metadata with page, pageSize, total, totalPages", async () => {
    const res = await request(app)
      .get(`/api/tickets?requesterId=${requesterAId}&page=1&pageSize=1`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.pagination.page).toBe(1);
    expect(res.body.pagination.pageSize).toBe(1);
    expect(res.body.pagination.total).toBeGreaterThanOrEqual(2);
    expect(res.body.pagination.totalPages).toBeGreaterThanOrEqual(2);
  });

  it("returns 400 Bad Request when requesterId is missing", async () => {
    const res = await request(app).get("/api/tickets");
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });
});
