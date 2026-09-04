import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";

describe("Ticket Creation API (Issue 3 — API-02, API-03, API-04)", () => {
  it("API-02: creates a valid ticket and returns HTTP 201 with generated Ticket Number", async () => {
    const payload = {
      requesterId: 1,
      categoryId: 1,
      relatedSystemId: 1,
      requestedPriority: "HIGH",
      summary: "Cannot log in to Email",
      description: "My email credentials are being rejected on Outlook client since this morning.",
    };

    const res = await request(app)
      .post("/api/tickets")
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    expect(res.body.ticketNumber).toMatch(/^TKT-\d{4}-\d{6}$/);
    expect(res.body.currentStatus).toBe("New");
    expect(res.body.summary).toBe(payload.summary);
    expect(res.body.description).toBe(payload.description);
    expect(res.body.requestedPriority).toBe("HIGH");
    expect(res.body.requesterId).toBe(1);
    expect(res.body.categoryId).toBe(1);
    expect(res.body.relatedSystemId).toBe(1);
  });

  it("API-03: rejects ticket with short summary (< 5 chars) with HTTP 400", async () => {
    const payload = {
      requesterId: 1,
      categoryId: 1,
      relatedSystemId: 1,
      requestedPriority: "MEDIUM",
      summary: "Bad",
      description: "This description is long enough to pass validation.",
    };

    const res = await request(app)
      .post("/api/tickets")
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
    expect(res.body.details).toBeDefined();
    const summaryError = res.body.details.find((d: { field: string }) => d.field === "summary");
    expect(summaryError).toBeDefined();
  });

  it("API-03: rejects ticket with short description (< 10 chars) with HTTP 400", async () => {
    const payload = {
      requesterId: 1,
      categoryId: 1,
      relatedSystemId: 1,
      requestedPriority: "MEDIUM",
      summary: "Valid summary text",
      description: "Too short",
    };

    const res = await request(app)
      .post("/api/tickets")
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
    const descError = res.body.details.find((d: { field: string }) => d.field === "description");
    expect(descError).toBeDefined();
  });

  it("API-04: creates a ticket with a valid file attachment", async () => {
    const res = await request(app)
      .post("/api/tickets")
      .field("requesterId", "1")
      .field("categoryId", "2")
      .field("relatedSystemId", "6")
      .field("requestedPriority", "MEDIUM")
      .field("summary", "Laptop screen flickering intermittently")
      .field("description", "Screen starts flickering after about 15 minutes of usage.")
      .attach("files", Buffer.from("fake-pdf-content"), {
        filename: "screenshot.pdf",
        contentType: "application/pdf",
      });

    expect(res.status).toBe(201);
    expect(res.body.ticketNumber).toMatch(/^TKT-\d{4}-\d{6}$/);
    expect(Array.isArray(res.body.attachments)).toBe(true);
    expect(res.body.attachments.length).toBe(1);
    expect(res.body.attachments[0].originalName).toBe("screenshot.pdf");
    expect(res.body.attachments[0].mimeType).toBe("application/pdf");
    expect(res.body.attachments[0].isRemoved).toBe(false);
  });
});
