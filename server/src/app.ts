import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { getPrisma } from "./prisma.js";
import { generateTicketNumber } from "./utils/ticketNumber.js";
import { upload } from "./middleware/upload.js";
import type { Priority, Prisma } from "@prisma/client";

import { authRouter } from "./routes/auth.js";
import { staffRouter, handleStatusUpdate } from "./routes/staff.js";
import { commentsRouter } from "./routes/comments.js";
import { notesRouter } from "./routes/notes.js";
import { adminRouter } from "./routes/admin.js";
import { actionsTakenRouter } from "./routes/actionsTaken.js";
import { dashboardRouter } from "./routes/dashboard.js";
import { extractToken, requireAuth, requirePasswordChanged, requireRole } from "./middleware/auth.js";
import { verifyToken } from "./utils/jwt.js";

export const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Global token context extraction middleware
app.use((req: Request, _res: Response, next: NextFunction) => {
  const token = extractToken(req);
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      req.user = payload;
    }
  }
  next();
});

// Authentication routes
app.use("/api/auth", authRouter);

// IT Staff routes
app.use("/api/staff", staffRouter);

// Dashboard routes (Lab 4 Issue 5)
app.use("/api/dashboard", dashboardRouter);

// Ticket Collaboration routes (Public Comments, Internal Notes & Actions Taken)
app.use("/api/tickets", commentsRouter);
app.use("/api/tickets", notesRouter);
app.use("/api/tickets", actionsTakenRouter);

// Administrator routes
app.use("/api/admin", adminRouter);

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
// Tickets (Issue 3, 4, 5)
// ---------------------------------------------------------------------------
const VALID_PRIORITIES: Priority[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

// POST /api/tickets - Create Ticket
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

      const rawRequesterId = req.user ? req.user.id : req.body.requesterId;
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

      // Verify Requester exists and is active (checks User first, fallback to RequesterUser)
      const requester = (await prisma.user.findUnique({ where: { id: requesterId } })) ||
        (await prisma.requesterUser.findUnique({ where: { id: requesterId } }));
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
          itPriority: priority,
          currentStatus: "New",
          requesterResolved: false,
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

// GET /api/tickets - Query Paginated Tickets for Selected Requester (Issue 4)
app.get("/api/tickets", async (req: Request, res: Response) => {
  try {
    let requesterId: number;
    if (req.user) {
      requesterId = req.user.id;
    } else {
      const rawRequesterId = req.query.requesterId || req.headers["x-requester-id"];
      requesterId = Number(rawRequesterId);

      if (!rawRequesterId || isNaN(requesterId)) {
        return res.status(400).json({
          error: "Bad Request",
          message: "requesterId query parameter or X-Requester-Id header is required",
        });
      }
    }

    const prisma = getPrisma();

    // Verify requester exists (User or RequesterUser)
    const requester = (await prisma.user.findUnique({ where: { id: requesterId } })) ||
      (await prisma.requesterUser.findUnique({ where: { id: requesterId } }));
    if (!requester) {
      return res.status(404).json({
        error: "Not Found",
        message: "Requester not found",
      });
    }

    // Build filter conditions
    const where: Prisma.TicketWhereInput = {
      requesterId,
    };

    // Search by summary or ticket number
    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const searchTerm = req.query.search.trim();
      where.OR = [
        { ticketNumber: { contains: searchTerm, mode: "insensitive" } },
        { summary: { contains: searchTerm, mode: "insensitive" } },
      ];
    }

    // Filter by Category
    if (req.query.categoryId) {
      const catId = Number(req.query.categoryId);
      if (!isNaN(catId)) {
        where.categoryId = catId;
      }
    }

    // Filter by Priority
    if (req.query.requestedPriority && typeof req.query.requestedPriority === "string") {
      const p = req.query.requestedPriority.toUpperCase();
      if (VALID_PRIORITIES.includes(p as Priority)) {
        where.requestedPriority = p as Priority;
      }
    }

    // Filter by Status
    if (req.query.currentStatus && typeof req.query.currentStatus === "string") {
      where.currentStatus = req.query.currentStatus;
    }

    // Pagination params
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const pageSize = Math.min(50, Math.max(1, parseInt(req.query.pageSize as string, 10) || 10));
    const skip = (page - 1) * pageSize;

    // Sorting params
    const sortBy = (req.query.sortBy as string) || "createdAt";
    const sortOrder = (req.query.sortOrder as string)?.toLowerCase() === "asc" ? "asc" : "desc";

    const allowedSortFields = ["createdAt", "updatedAt", "ticketNumber", "requestedPriority", "currentStatus"];
    const orderByField = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";

    // Query data and total count concurrently
    const [total, tickets] = await Promise.all([
      prisma.ticket.count({ where }),
      prisma.ticket.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { [orderByField]: sortOrder },
        include: {
          category: { select: { id: true, name: true } },
          relatedSystem: { select: { id: true, name: true, description: true } },
          attachments: {
            where: { isRemoved: false },
            select: { id: true },
          },
        },
      }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    const formattedTickets = tickets.map((t) => ({
      id: t.id,
      ticketNumber: t.ticketNumber,
      requesterId: t.requesterId,
      summary: t.summary,
      description: t.description,
      requestedPriority: t.requestedPriority,
      currentStatus: t.currentStatus,
      category: t.category,
      relatedSystem: t.relatedSystem,
      attachmentCount: t.attachments.length,
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
    }));

    return res.status(200).json({
      data: formattedTickets,
      pagination: {
        total,
        page,
        pageSize,
        totalPages,
      },
    });
  } catch (err) {
    console.error("Error fetching tickets:", err);
    return res.status(500).json({ error: "Internal Server Error", message: "Failed to fetch tickets" });
  }
});

// ---------------------------------------------------------------------------
// Ticket Detail & Ownership Protection (Issue 5: GET /api/tickets/:id)
// ---------------------------------------------------------------------------
app.get("/api/tickets/:id", async (req: Request, res: Response) => {
  try {
    const ticketId = Number(req.params.id);
    if (isNaN(ticketId)) {
      return res.status(400).json({ error: "Bad Request", message: "Invalid ticket ID" });
    }

    const prisma = getPrisma();
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        category: { select: { id: true, name: true } },
        relatedSystem: { select: { id: true, name: true, description: true } },
        requester: { select: { id: true, fullName: true, email: true } },
        attachments: {
          orderBy: { createdAt: "asc" },
        },
        publicComments: {
          include: {
            author: { select: { id: true, fullName: true, role: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        actionsTaken: {
          include: {
            performedBy: { select: { id: true, fullName: true, email: true, role: true } },
          },
          orderBy: { actionDateTime: "asc" },
        },
      },
    });

    if (!ticket) {
      return res.status(404).json({ error: "Not Found", message: "Ticket not found" });
    }

    // Strict Cross-Requester Ownership Check (AC-05 / BR-05)
    if (req.user) {
      if (req.user.role === "REQUESTER" && ticket.requesterId !== req.user.id) {
        return res.status(403).json({
          error: "Forbidden",
          message: "Access denied. You do not have permission to view tickets owned by another requester.",
        });
      }
    } else {
      const rawRequesterId = req.query.requesterId || req.headers["x-requester-id"];
      const requesterId = Number(rawRequesterId);
      if (!rawRequesterId || isNaN(requesterId)) {
        return res.status(400).json({
          error: "Bad Request",
          message: "requesterId query parameter or X-Requester-Id header is required",
        });
      }
      if (ticket.requesterId !== requesterId) {
        return res.status(403).json({
          error: "Forbidden",
          message: "Access denied. You do not have permission to view tickets owned by another requester.",
        });
      }
    }

    return res.status(200).json(ticket);
  } catch (err) {
    console.error("Error fetching ticket detail:", err);
    return res.status(500).json({ error: "Internal Server Error", message: "Failed to fetch ticket detail" });
  }
});

// PATCH /api/tickets/:id/resolve-intent - Requester indicates problem resolved (FR-07 / AC-07)
app.patch("/api/tickets/:id/resolve-intent", async (req: Request, res: Response) => {
  try {
    const ticketId = Number(req.params.id);
    if (isNaN(ticketId)) {
      return res.status(400).json({ error: "Bad Request", message: "Invalid ticket ID" });
    }

    const requesterId = req.user ? req.user.id : Number(req.body.requesterId || req.headers["x-requester-id"]);
    const prisma = getPrisma();
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });

    if (!ticket) {
      return res.status(404).json({ error: "Not Found", message: "Ticket not found" });
    }

    if (ticket.requesterId !== requesterId) {
      console.log("DEBUG resolve-intent mismatch:", { ticketRequesterId: ticket.requesterId, requesterId, user: req.user });
      return res.status(403).json({ error: "Forbidden", message: "Access denied" });
    }

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { requesterResolved: true },
    });

    return res.status(200).json({
      id: updated.id,
      ticketNumber: updated.ticketNumber,
      requesterResolved: updated.requesterResolved,
      message: "Resolution intent recorded",
    });
  } catch (err) {
    console.error("Error recording resolution intent:", err);
    return res.status(500).json({ error: "Internal Server Error", message: "Failed to record resolution intent" });
  }
});

// POST /api/tickets/:id/requester-resolve (Lab 4 API Spec 3.2 Resolution Gate)
app.post(
  "/api/tickets/:id/requester-resolve",
  requireAuth,
  requirePasswordChanged,
  async (req: Request, res: Response) => {
    try {
      const ticketId = Number(req.params.id);
      if (isNaN(ticketId)) {
        return res.status(400).json({ error: "Bad Request", message: "Invalid ticket ID" });
      }

      const prisma = getPrisma();
      const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });

      if (!ticket) {
        return res.status(404).json({ error: "Not Found", message: "Ticket not found" });
      }

      if (req.user!.role === "REQUESTER" && ticket.requesterId !== req.user!.id) {
        return res.status(403).json({
          error: "Forbidden",
          message: "Access denied: you can only indicate resolution on your own tickets.",
        });
      }

      // Resolution Gate: sets requesterResolved to true, currentStatus remains unchanged
      const updated = await prisma.ticket.update({
        where: { id: ticketId },
        data: { requesterResolved: true },
      });

      return res.status(200).json({
        id: updated.id,
        ticketNumber: updated.ticketNumber,
        currentStatus: updated.currentStatus,
        requesterResolved: updated.requesterResolved,
        message: "Advisory resolution recorded. IT Staff will review and formally resolve the ticket.",
      });
    } catch (err) {
      console.error("Error recording requester resolution:", err);
      return res.status(500).json({ error: "Internal Server Error", message: "Failed to record resolution" });
    }
  }
);

// PATCH /api/tickets/:id/status (Lab 4 API Spec 3.1 Status Transitions & Concurrency)
app.patch(
  "/api/tickets/:id/status",
  requireAuth,
  requirePasswordChanged,
  requireRole("IT_STAFF", "ADMINISTRATOR"),
  handleStatusUpdate
);


// ---------------------------------------------------------------------------
// Attachment Management (Issue 5: Upload, Download & Soft Removal)
// ---------------------------------------------------------------------------

// POST /api/tickets/:id/attachments - Add Attachment to Existing Ticket
app.post(
  "/api/tickets/:id/attachments",
  (req: Request, res: Response, next: NextFunction) => {
    upload.single("file")(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          error: "Attachment Upload Error",
          message: err.message,
        });
      }
      next();
    });
  },
  async (req: Request, res: Response) => {
    try {
      const ticketId = Number(req.params.id);
      const rawRequesterId = req.body.requesterId || req.query.requesterId || req.headers["x-requester-id"];
      const requesterId = Number(rawRequesterId);

      if (isNaN(ticketId)) {
        return res.status(400).json({ error: "Bad Request", message: "Invalid ticket ID" });
      }

      if (!req.file) {
        return res.status(400).json({ error: "Bad Request", message: "No file uploaded" });
      }

      const prisma = getPrisma();
      const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
        include: { attachments: { where: { isRemoved: false } } },
      });

      if (!ticket) {
        return res.status(404).json({ error: "Not Found", message: "Ticket not found" });
      }

      if (ticket.requesterId !== requesterId) {
        return res.status(403).json({ error: "Forbidden", message: "Access denied" });
      }

      if (ticket.attachments.length >= 5) {
        return res.status(400).json({
          error: "Limit Exceeded",
          message: "Maximum limit of 5 active attachments per ticket reached",
        });
      }

      const attachment = await prisma.attachment.create({
        data: {
          ticketId,
          originalName: req.file.originalname,
          storedName: req.file.filename,
          mimeType: req.file.mimetype,
          sizeBytes: req.file.size,
          isRemoved: false,
        },
      });

      return res.status(201).json(attachment);
    } catch (err) {
      console.error("Error uploading attachment:", err);
      return res.status(500).json({ error: "Internal Server Error", message: "Failed to upload attachment" });
    }
  }
);

// GET /api/attachments/:id/download - Download Attachment (Blocked if soft-removed)
app.get("/api/attachments/:id/download", async (req: Request, res: Response) => {
  try {
    const attachmentId = Number(req.params.id);
    const rawRequesterId = req.query.requesterId || req.headers["x-requester-id"];
    const requesterId = Number(rawRequesterId);

    if (isNaN(attachmentId)) {
      return res.status(400).json({ error: "Bad Request", message: "Invalid attachment ID" });
    }

    const prisma = getPrisma();
    const attachment = await prisma.attachment.findUnique({
      where: { id: attachmentId },
      include: { ticket: true },
    });

    if (!attachment) {
      return res.status(404).json({ error: "Not Found", message: "Attachment not found" });
    }

    if (attachment.ticket.requesterId !== requesterId) {
      return res.status(403).json({ error: "Forbidden", message: "Access denied" });
    }

    // Block Download if Soft-Removed (BR-11 / AC-09)
    if (attachment.isRemoved) {
      return res.status(410).json({
        error: "Gone",
        message: "This attachment was removed and is no longer available for download.",
      });
    }

    const uploadDir = path.resolve(process.cwd(), "uploads", "attachments");
    const filePath = path.join(uploadDir, attachment.storedName);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "Not Found", message: "Attachment file missing from storage" });
    }

    return res.download(filePath, attachment.originalName);
  } catch (err) {
    console.error("Error downloading attachment:", err);
    return res.status(500).json({ error: "Internal Server Error", message: "Failed to download attachment" });
  }
});

// PATCH /api/attachments/:id/remove - Soft-Remove Attachment with Mandatory Reason
app.patch("/api/attachments/:id/remove", async (req: Request, res: Response) => {
  try {
    const attachmentId = Number(req.params.id);
    const rawRequesterId = req.body.requesterId || req.headers["x-requester-id"];
    const requesterId = Number(rawRequesterId);
    const removalReason = typeof req.body.removalReason === "string" ? req.body.removalReason.trim() : "";

    if (isNaN(attachmentId)) {
      return res.status(400).json({ error: "Bad Request", message: "Invalid attachment ID" });
    }

    if (!removalReason || removalReason.length < 3 || removalReason.length > 255) {
      return res.status(400).json({
        error: "Bad Request",
        message: "A valid removal reason (3–255 characters) is mandatory to remove an attachment.",
      });
    }

    const prisma = getPrisma();
    const attachment = await prisma.attachment.findUnique({
      where: { id: attachmentId },
      include: { ticket: true },
    });

    if (!attachment) {
      return res.status(404).json({ error: "Not Found", message: "Attachment not found" });
    }

    if (attachment.ticket.requesterId !== requesterId) {
      return res.status(403).json({ error: "Forbidden", message: "Access denied" });
    }

    // Soft-remove in database
    const updated = await prisma.attachment.update({
      where: { id: attachmentId },
      data: {
        isRemoved: true,
        removalReason,
        removedAt: new Date(),
      },
    });

    return res.status(200).json(updated);
  } catch (err) {
    console.error("Error removing attachment:", err);
    return res.status(500).json({ error: "Internal Server Error", message: "Failed to remove attachment" });
  }
});

export default app;
