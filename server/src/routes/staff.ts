import { Router, Request, Response } from "express";
import { getPrisma } from "../prisma.js";
import { requireAuth, requirePasswordChanged, requireRole } from "../middleware/auth.js";
import type { Priority, Prisma } from "@prisma/client";

export const staffRouter = Router();

// Enforce authentication, password change barrier, and IT_STAFF / ADMINISTRATOR role for all staff routes
staffRouter.use(requireAuth);
staffRouter.use(requirePasswordChanged);
staffRouter.use(requireRole("IT_STAFF", "ADMINISTRATOR"));

// GET /api/staff/tickets - Ticket Queue with search, filter, sort, and pagination
staffRouter.get("/tickets", async (req: Request, res: Response) => {
  try {
    const prisma = getPrisma();

    // Query parameters
    const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;
    const status = typeof req.query.status === "string" ? req.query.status.trim() : undefined;
    const requestedPriority = typeof req.query.requestedPriority === "string" ? req.query.requestedPriority.trim() : undefined;
    const itPriority = typeof req.query.itPriority === "string" ? req.query.itPriority.trim() : undefined;
    const ownerIdParam = typeof req.query.ownerId === "string" ? req.query.ownerId.trim() : undefined;

    // Pagination sanitization (API-13)
    let page = parseInt(req.query.page as string, 10);
    if (isNaN(page) || page < 1) {
      page = 1;
    }

    let pageSize = parseInt(req.query.pageSize as string, 10);
    if (isNaN(pageSize) || pageSize < 1) {
      pageSize = 10;
    } else if (pageSize > 100) {
      pageSize = 100;
    }

    // Sorting
    const allowedSortFields = [
      "createdAt",
      "updatedAt",
      "ticketNumber",
      "currentStatus",
      "itPriority",
      "requestedPriority",
    ];
    const sortBy = allowedSortFields.includes(String(req.query.sortBy)) ? String(req.query.sortBy) : "createdAt";
    const sortOrder = req.query.sortOrder === "asc" ? "asc" : "desc";

    // Build filter where clause
    const where: Prisma.TicketWhereInput = {};

    if (search) {
      where.OR = [
        { ticketNumber: { contains: search, mode: "insensitive" } },
        { summary: { contains: search, mode: "insensitive" } },
      ];
    }

    if (status && status !== "ALL" && status !== "") {
      where.currentStatus = { equals: status, mode: "insensitive" };
    }

    if (
      requestedPriority &&
      ["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(requestedPriority.toUpperCase())
    ) {
      where.requestedPriority = requestedPriority.toUpperCase() as Priority;
    }

    if (
      itPriority &&
      ["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(itPriority.toUpperCase())
    ) {
      where.itPriority = itPriority.toUpperCase() as Priority;
    }

    if (ownerIdParam && ownerIdParam !== "ALL" && ownerIdParam !== "") {
      if (ownerIdParam.toLowerCase() === "unassigned") {
        where.ownerId = null;
      } else {
        const parsedOwnerId = parseInt(ownerIdParam, 10);
        if (!isNaN(parsedOwnerId)) {
          where.ownerId = parsedOwnerId;
        }
      }
    }

    // Execute count and query
    const total = await prisma.ticket.count({ where });
    const tickets = await prisma.ticket.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        category: { select: { id: true, name: true } },
        relatedSystem: { select: { id: true, name: true } },
        requester: { select: { id: true, fullName: true, email: true } },
        owner: { select: { id: true, fullName: true, email: true } },
        _count: {
          select: {
            attachments: true,
            publicComments: true,
            internalNotes: true,
          },
        },
      },
    });

    const items = tickets.map((t) => ({
      id: t.id,
      ticketNumber: t.ticketNumber,
      summary: t.summary,
      description: t.description,
      category: t.category.name,
      categoryName: t.category.name,
      categoryId: t.categoryId,
      relatedSystem: t.relatedSystem ? t.relatedSystem.name : null,
      relatedSystemId: t.relatedSystemId,
      requestedPriority: t.requestedPriority,
      itPriority: t.itPriority,
      currentStatus: t.currentStatus,
      requester: t.requester
        ? { id: t.requester.id, fullName: t.requester.fullName, email: t.requester.email }
        : null,
      owner: t.owner
        ? { id: t.owner.id, fullName: t.owner.fullName, email: t.owner.email }
        : null,
      requesterResolved: t.requesterResolved,
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
      _count: t._count,
    }));

    const totalPages = Math.ceil(total / pageSize) || 1;

    res.status(200).json({
      items,
      data: items,
      total,
      page,
      pageSize,
      totalPages,
    });
  } catch (err) {
    console.error("Error retrieving staff ticket queue:", err);
    res.status(500).json({
      error: "InternalServerError",
      message: "Failed to retrieve ticket queue",
    });
  }
});
