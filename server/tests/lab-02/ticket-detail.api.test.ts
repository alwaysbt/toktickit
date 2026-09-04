import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";

describe("Ticket Detail & Ownership API (Issue 5 — API-07, API-10)", () => {
  let requesterAId: number;
  let requesterBId: number;
  let ticketAId: number;
  let ticketBId: number;

  beforeAll(async () => {
    const prisma = getPrisma();
    const users = await prisma.requesterUser.findMany({ where: { isActive: true }, take: 2 });
    requesterAId = users[0].id;
    requesterBId = users[1].id;

    const category = await prisma.category.findFirst();
    const system = await prisma.relatedSystem.findFirst();

    // Clean test tickets
    await prisma.ticket.deleteMany({
      where: {
        ticketNumber: {
          in: ["TKT-2026-800001", "TKT-2026-800002"],
        },
      },
    });

    const tA = await prisma.ticket.create({
      data: {
        ticketNumber: "TKT-2026-800001",
        requesterId: requesterAId,
        categoryId: category!.id,
        relatedSystemId: system!.id,
        requestedPriority: "HIGH",
        currentStatus: "New",
        summary: "Detail Test Ticket A",
        description: "Testing owned ticket detail retrieval.",
      },
    });
    ticketAId = tA.id;

    const tB = await prisma.ticket.create({
      data: {
        ticketNumber: "TKT-2026-800002",
        requesterId: requesterBId,
        categoryId: category!.id,
        relatedSystemId: system!.id,
        requestedPriority: "MEDIUM",
        currentStatus: "New",
        summary: "Detail Test Ticket B",
        description: "Testing cross-requester protection.",
      },
    });
    ticketBId = tB.id;
  });

  it("API-07 / AC-08: fetches full ticket detail for an owned ticket", async () => {
    const res = await request(app)
      .get(`/api/tickets/${ticketAId}?requesterId=${requesterAId}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(ticketAId);
    expect(res.body.ticketNumber).toBe("TKT-2026-800001");
    expect(res.body.summary).toBe("Detail Test Ticket A");
    expect(res.body.description).toBe("Testing owned ticket detail retrieval.");
    expect(res.body).toHaveProperty("category");
    expect(res.body).toHaveProperty("relatedSystem");
    expect(res.body).toHaveProperty("requester");
    expect(res.body).toHaveProperty("attachments");
  });

  it("API-10 / AC-10: returns 403 Forbidden when Requester B attempts to access Requester A's ticket", async () => {
    const res = await request(app)
      .get(`/api/tickets/${ticketAId}?requesterId=${requesterBId}`);

    expect(res.status).toBe(403);
    expect(res.body).toHaveProperty("error");
    expect(res.body.error).toMatch(/Forbidden|Access Denied/i);
  });

  it("returns 404 Not Found for non-existent ticket ID", async () => {
    const res = await request(app)
      .get(`/api/tickets/999999?requesterId=${requesterAId}`);

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("error");
  });
});
