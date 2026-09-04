import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";

describe("Attachment Lifecycle API (Issue 5 — API-08, API-09)", () => {
  let requesterId: number;
  let otherRequesterId: number;
  let ticketId: number;
  let attachmentId: number;

  beforeAll(async () => {
    const prisma = getPrisma();
    const users = await prisma.requesterUser.findMany({ where: { isActive: true }, take: 2 });
    requesterId = users[0].id;
    otherRequesterId = users[1].id;

    const category = await prisma.category.findFirst();
    const system = await prisma.relatedSystem.findFirst();

    // Clean test ticket
    await prisma.ticket.deleteMany({
      where: {
        ticketNumber: "TKT-2026-700001",
      },
    });

    const ticket = await prisma.ticket.create({
      data: {
        ticketNumber: "TKT-2026-700001",
        requesterId,
        categoryId: category!.id,
        relatedSystemId: system!.id,
        requestedPriority: "MEDIUM",
        currentStatus: "New",
        summary: "Attachment Lifecycle Ticket",
        description: "Testing attachment upload, download, and soft-removal.",
      },
    });
    ticketId = ticket.id;
  });

  it("uploads an attachment to an existing owned ticket", async () => {
    const res = await request(app)
      .post(`/api/tickets/${ticketId}/attachments`)
      .field("requesterId", String(requesterId))
      .attach("file", Buffer.from("sample log content"), {
        filename: "error_log.pdf",
        contentType: "application/pdf",
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    expect(res.body.originalName).toBe("error_log.pdf");
    expect(res.body.isRemoved).toBe(false);
    attachmentId = res.body.id;
  });

  it("downloads an active attachment successfully", async () => {
    const res = await request(app)
      .get(`/api/attachments/${attachmentId}/download?requesterId=${requesterId}`);

    expect(res.status).toBe(200);
    expect(res.headers["content-disposition"]).toContain("error_log.pdf");
  });

  it("API-08 / AC-09: soft-removes an attachment with a mandatory reason", async () => {
    const res = await request(app)
      .patch(`/api/attachments/${attachmentId}/remove`)
      .send({
        requesterId,
        removalReason: "Uploaded wrong log file containing sensitive data",
      });

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(attachmentId);
    expect(res.body.isRemoved).toBe(true);
    expect(res.body.removalReason).toBe("Uploaded wrong log file containing sensitive data");
    expect(res.body).toHaveProperty("removedAt");
  });

  it("API-09 / AC-09: blocks download of a soft-removed attachment (410 Gone / 404)", async () => {
    const res = await request(app)
      .get(`/api/attachments/${attachmentId}/download?requesterId=${requesterId}`);

    expect([404, 410]).toContain(res.status);
    expect(res.body).toHaveProperty("error");
  });

  it("rejects attachment removal without a valid reason (HTTP 400)", async () => {
    const res = await request(app)
      .patch(`/api/attachments/${attachmentId}/remove`)
      .send({
        requesterId,
        removalReason: "",
      });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("rejects unauthorized cross-requester attachment download (HTTP 403)", async () => {
    const res = await request(app)
      .get(`/api/attachments/${attachmentId}/download?requesterId=${otherRequesterId}`);

    expect(res.status).toBe(403);
  });
});
