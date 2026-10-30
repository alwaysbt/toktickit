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

// GET /api/staff/users - Active staff and admin users for ownership assignment
staffRouter.get("/users", async (_req: Request, res: Response) => {
  try {
    const prisma = getPrisma();
    const users = await prisma.user.findMany({
      where: {
        role: { in: ["IT_STAFF", "ADMINISTRATOR"] },
        isActive: true,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
      },
      orderBy: { fullName: "asc" },
    });
    res.status(200).json(users);
  } catch (err) {
    console.error("Error retrieving staff users:", err);
    res.status(500).json({ error: "InternalServerError", message: "Failed to retrieve staff users" });
  }
});

// GET /api/staff/tickets/:id - Full ticket detail for IT Staff/Admin
staffRouter.get("/tickets/:id", async (req: Request, res: Response) => {
  try {
    const ticketId = parseInt(req.params.id, 10);
    if (isNaN(ticketId)) {
      return res.status(400).json({ error: "BadRequest", message: "Invalid ticket ID" });
    }

    const prisma = getPrisma();
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        category: { select: { id: true, name: true } },
        relatedSystem: { select: { id: true, name: true } },
        requester: { select: { id: true, fullName: true, email: true } },
        owner: { select: { id: true, fullName: true, email: true } },
        attachments: {
          select: {
            id: true,
            ticketId: true,
            originalName: true,
            mimeType: true,
            sizeBytes: true,
            isRemoved: true,
            removalReason: true,
            removedAt: true,
            createdAt: true,
          },
          orderBy: { createdAt: "asc" },
        },
        publicComments: {
          include: {
            author: { select: { id: true, fullName: true, role: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        internalNotes: {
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
      return res.status(404).json({ error: "NotFound", message: "Ticket not found" });
    }

    res.status(200).json({
      id: ticket.id,
      ticketNumber: ticket.ticketNumber,
      summary: ticket.summary,
      description: ticket.description,
      category: ticket.category.name,
      categoryName: ticket.category.name,
      categoryId: ticket.categoryId,
      relatedSystem: ticket.relatedSystem ? ticket.relatedSystem.name : null,
      relatedSystemId: ticket.relatedSystemId,
      requestedPriority: ticket.requestedPriority,
      itPriority: ticket.itPriority,
      currentStatus: ticket.currentStatus,
      requesterResolved: ticket.requesterResolved,
      createdAt: ticket.createdAt.toISOString(),
      updatedAt: ticket.updatedAt.toISOString(),
      requester: ticket.requester,
      owner: ticket.owner,
      attachments: ticket.attachments,
      publicComments: ticket.publicComments,
      internalNotes: ticket.internalNotes,
      actionsTaken: ticket.actionsTaken,
    });
  } catch (err) {
    console.error("Error retrieving staff ticket detail:", err);
    res.status(500).json({ error: "InternalServerError", message: "Failed to retrieve ticket detail" });
  }
});

// PATCH /api/staff/tickets/:id/ownership - Claim or reassign ticket
staffRouter.patch("/tickets/:id/ownership", async (req: Request, res: Response) => {
  try {
    const ticketId = parseInt(req.params.id, 10);
    if (isNaN(ticketId)) {
      return res.status(400).json({ error: "BadRequest", message: "Invalid ticket ID" });
    }

    const prisma = getPrisma();
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) {
      return res.status(404).json({ error: "NotFound", message: "Ticket not found" });
    }

    let targetOwnerId: number | null = null;
    if (req.body.claim === true) {
      targetOwnerId = req.user!.id;
    } else if (req.body.ownerId !== undefined) {
      targetOwnerId = req.body.ownerId !== null ? Number(req.body.ownerId) : null;
    }

    if (targetOwnerId !== null) {
      const ownerUser = await prisma.user.findUnique({ where: { id: targetOwnerId } });
      if (!ownerUser || !ownerUser.isActive || !["IT_STAFF", "ADMINISTRATOR"].includes(ownerUser.role)) {
        return res.status(400).json({
          error: "BadRequest",
          message: "Ticket owner must be an active user with role IT_STAFF or ADMINISTRATOR.",
        });
      }
    }

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { ownerId: targetOwnerId },
      include: {
        owner: { select: { id: true, fullName: true, email: true } },
      },
    });

    res.status(200).json(updated);
  } catch (err) {
    console.error("Error updating ticket ownership:", err);
    res.status(500).json({ error: "InternalServerError", message: "Failed to update ownership" });
  }
});

// PATCH /api/staff/tickets/:id/priority - Update IT Priority
staffRouter.patch("/tickets/:id/priority", async (req: Request, res: Response) => {
  try {
    const ticketId = parseInt(req.params.id, 10);
    if (isNaN(ticketId)) {
      return res.status(400).json({ error: "BadRequest", message: "Invalid ticket ID" });
    }

    const { itPriority } = req.body || {};
    const validPriorities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
    if (!itPriority || !validPriorities.includes(String(itPriority).toUpperCase())) {
      return res.status(400).json({
        error: "BadRequest",
        message: "Invalid IT priority. Must be one of LOW, MEDIUM, HIGH, CRITICAL.",
      });
    }

    const prisma = getPrisma();
    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { itPriority: String(itPriority).toUpperCase() as Priority },
    });

    res.status(200).json(updated);
  } catch (err) {
    console.error("Error updating IT priority:", err);
    res.status(500).json({ error: "InternalServerError", message: "Failed to update IT priority" });
  }
});

// Permitted status transitions matrix (BR-07 / FR-06)
export const PERMITTED_TRANSITIONS: Record<string, string[]> = {
  "new": ["open", "cancelled"],
  "open": ["in progress", "waiting for requester", "resolved", "cancelled"],
  "in progress": ["waiting for requester", "resolved", "cancelled"],
  "waiting for requester": ["in progress", "resolved", "cancelled"],
  "resolved": ["closed", "reopened"],
  "closed": ["reopened"],
  "reopened": ["in progress", "cancelled"],
  "cancelled": [],
};

export const STATUS_CANONICAL: Record<string, string> = {
  "new": "New",
  "open": "Open",
  "in progress": "In Progress",
  "waiting for requester": "Waiting for Requester",
  "resolved": "Resolved",
  "closed": "Closed",
  "reopened": "Reopened",
  "cancelled": "Cancelled",
};

// Core status update handler supporting concurrency check (BR-07, BR-08, BR-09)
export async function handleStatusUpdate(req: Request, res: Response) {
  try {
    const ticketId = parseInt(req.params.id, 10);
    if (isNaN(ticketId)) {
      return res.status(400).json({ error: "BadRequest", message: "Invalid ticket ID" });
    }

    const { currentStatus, status, expectedUpdatedAt } = req.body || {};
    const rawTarget = currentStatus || status;
    if (!rawTarget || typeof rawTarget !== "string") {
      return res.status(400).json({ error: "BadRequest", message: "Target status is required" });
    }

    const prisma = getPrisma();
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) {
      return res.status(404).json({ error: "NotFound", message: "Ticket not found" });
    }

    // Optimistic Concurrency Control (BR-09 / FR-08 / AC-08)
    if (expectedUpdatedAt && typeof expectedUpdatedAt === "string") {
      const serverIso = ticket.updatedAt.toISOString();
      if (serverIso !== expectedUpdatedAt) {
        return res.status(409).json({
          error: "Conflict",
          message: "This ticket has been modified by another user. Please reload the latest ticket status before making changes.",
          details: {
            serverUpdatedAt: serverIso,
            expectedUpdatedAt,
          },
        });
      }
    }

    const fromKey = ticket.currentStatus.toLowerCase();
    const toKey = rawTarget.trim().toLowerCase();

    const allowedTransitions = PERMITTED_TRANSITIONS[fromKey] || [];
    if (!allowedTransitions.includes(toKey)) {
      return res.status(400).json({
        error: "IllegalStatusTransition",
        message: `Status transition from '${ticket.currentStatus}' to '${rawTarget}' is not permitted.`,
      });
    }

    // Reopening a closed ticket requires Administrator role (BR-07)
    if (fromKey === "closed" && toKey === "reopened" && req.user?.role !== "ADMINISTRATOR") {
      return res.status(403).json({
        error: "Forbidden",
        message: "Only Administrators are authorized to reopen a closed ticket.",
      });
    }

    const targetStatus = STATUS_CANONICAL[toKey] || rawTarget.trim();
    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { currentStatus: targetStatus },
    });

    return res.status(200).json({
      id: updated.id,
      ticketNumber: updated.ticketNumber,
      currentStatus: updated.currentStatus,
      requesterResolved: updated.requesterResolved,
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (err) {
    console.error("Error updating ticket status:", err);
    return res.status(500).json({ error: "InternalServerError", message: "Failed to update ticket status" });
  }
}

// PATCH /api/staff/tickets/:id/status - Status transitions
staffRouter.patch("/tickets/:id/status", handleStatusUpdate);

