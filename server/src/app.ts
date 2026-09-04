import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import { getPrisma } from "./prisma.js";
import { generateTicketNumber } from "./utils/ticketNumber.js";
import { upload } from "./middleware/upload.js";
import type { Priority } from "@prisma/client";

export const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------
app.get("/api/health", (_req: Request, res: Response) => {
  res.status(200).json({ status: "ok", service: "TokTickIT API" });
});

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
app.get("/api/categories", async (_req: Request, res: Response) => {
  try {
    const categories = await getPrisma().category.findMany({
      select: { id: true, name: true },
      orderBy: { id: "asc" },
    });
    res.status(200).json(categories);
  } catch (err) {
    console.error("Error fetching categories:", err);
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

// ---------------------------------------------------------------------------
// Related Systems
// ---------------------------------------------------------------------------
app.get("/api/related-systems", async (_req: Request, res: Response) => {
  try {
    const systems = await getPrisma().relatedSystem.findMany({
      where: { isActive: true },
      select: { id: true, name: true, description: true, isActive: true },
      orderBy: { id: "asc" },
    });
    res.status(200).json(systems);
  } catch (err) {
    console.error("Error fetching related systems:", err);
    res.status(500).json({ error: "Failed to fetch related systems" });
  }
});

// ---------------------------------------------------------------------------
// Requesters
// ---------------------------------------------------------------------------
app.get("/api/requesters", async (req: Request, res: Response) => {
  try {
    const activeOnly = req.query.activeOnly !== "false";
    const whereClause = activeOnly ? { isActive: true } : {};
    const requesters = await getPrisma().requesterUser.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        email: true,
        department: true,
        isActive: true,
      },
      orderBy: { id: "asc" },
    });
    res.status(200).json(requesters);
  } catch (err) {
    console.error("Error fetching requesters:", err);
    res.status(500).json({ error: "Failed to fetch requesters" });
  }
});

// ---------------------------------------------------------------------------
// Tickets (Issue 3: Create Ticket)
// ---------------------------------------------------------------------------
const VALID_PRIORITIES: Priority[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

app.post(
  "/api/tickets",
  (req: Request, res: Response, next: NextFunction) => {
    upload.array("files", 5)(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          error: "Attachment Upload Error",
          message: err.message,
          details: [{ field: "files", message: err.message }],
        });
      }
      next();
    });
  },
  async (req: Request, res: Response) => {
    try {
      const details: { field: string; message: string }[] = [];

      const rawRequesterId = req.body.requesterId;
      const rawCategoryId = req.body.categoryId;
      const rawRelatedSystemId = req.body.relatedSystemId;
      const rawPriority = req.body.requestedPriority;
      const summary = typeof req.body.summary === "string" ? req.body.summary.trim() : "";
      const description = typeof req.body.description === "string" ? req.body.description.trim() : "";

      const requesterId = Number(rawRequesterId);
      const categoryId = Number(rawCategoryId);
      const relatedSystemId = Number(rawRelatedSystemId);

      // Validate Requester ID
      if (!rawRequesterId || isNaN(requesterId)) {
        details.push({ field: "requesterId", message: "A valid Requester ID is required" });
      }

      // Validate Category ID
      if (!rawCategoryId || isNaN(categoryId)) {
        details.push({ field: "categoryId", message: "Category selection is required" });
      }

      // Validate Related System ID
      if (!rawRelatedSystemId || isNaN(relatedSystemId)) {
        details.push({ field: "relatedSystemId", message: "Related System selection is required" });
      }

      // Validate Summary (5-120 chars)
      if (!summary || summary.length < 5 || summary.length > 120) {
        details.push({
          field: "summary",
          message: "Summary must be between 5 and 120 characters",
        });
      }

      // Validate Description (10-2000 chars)
      if (!description || description.length < 10 || description.length > 2000) {
        details.push({
          field: "description",
          message: "Description must be between 10 and 2000 characters",
        });
      }

      // Validate Priority
      let priority: Priority = "MEDIUM";
      if (rawPriority) {
        if (!VALID_PRIORITIES.includes(rawPriority as Priority)) {
          details.push({
            field: "requestedPriority",
            message: "Priority must be one of: LOW, MEDIUM, HIGH, CRITICAL",
          });
        } else {
          priority = rawPriority as Priority;
        }
      }

      if (details.length > 0) {
        return res.status(400).json({
          error: "Validation Error",
          message: "One or more fields failed validation",
          details,
        });
      }

      const prisma = getPrisma();

      // Verify Requester exists and is active
      const requester = await prisma.requesterUser.findUnique({
        where: { id: requesterId },
      });
      if (!requester || !requester.isActive) {
        return res.status(400).json({
          error: "Invalid Requester",
          message: "The specified requester is not active or does not exist",
        });
      }

      // Verify Category exists
      const category = await prisma.category.findUnique({
        where: { id: categoryId },
      });
      if (!category) {
        return res.status(400).json({
          error: "Invalid Category",
          message: "The specified category does not exist",
        });
      }

      // Verify Related System exists
      const relatedSystem = await prisma.relatedSystem.findUnique({
        where: { id: relatedSystemId },
      });
      if (!relatedSystem || !relatedSystem.isActive) {
        return res.status(400).json({
          error: "Invalid Related System",
          message: "The specified related system does not exist or is inactive",
        });
      }

      const ticketNumber = await generateTicketNumber();
      const files = (req.files as Express.Multer.File[]) || [];

      // Create ticket with attachments in database
      const ticket = await prisma.ticket.create({
        data: {
          ticketNumber,
          requesterId,
          categoryId,
          relatedSystemId,
          requestedPriority: priority,
          currentStatus: "New",
          summary,
          description,
          attachments: {
            create: files.map((file) => ({
              originalName: file.originalname,
              storedName: file.filename,
              mimeType: file.mimetype,
              sizeBytes: file.size,
              isRemoved: false,
            })),
          },
        },
        include: {
          category: { select: { id: true, name: true } },
          relatedSystem: { select: { id: true, name: true, description: true } },
          requester: { select: { id: true, name: true, email: true, department: true } },
          attachments: true,
        },
      });

      return res.status(201).json(ticket);
    } catch (err) {
      console.error("Error creating ticket:", err);
      return res.status(500).json({ error: "Internal Server Error", message: "Failed to create ticket" });
    }
  }
);

export default app;
