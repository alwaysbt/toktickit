import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";

describe("GET /api/requesters (API-01 / AC-01)", () => {
  it("returns HTTP 200 with an array of active requesters", async () => {
    const res = await request(app).get("/api/requesters");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(4);

    // Verify all returned requesters are active
    res.body.forEach((user: { id: number; name: string; email: string; department: string; isActive: boolean }) => {
      expect(user).toHaveProperty("id");
      expect(user).toHaveProperty("name");
      expect(user).toHaveProperty("email");
      expect(user).toHaveProperty("department");
      expect(user.isActive).toBe(true);
    });

    // Verify inactive users are NOT included
    const emails = res.body.map((u: { email: string }) => u.email);
    expect(emails).not.toContain("inactive.user@example.com");
  });
});
