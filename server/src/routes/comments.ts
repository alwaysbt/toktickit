import { Router, Request, Response } from "express";
import { getPrisma } from "../prisma.js";
import { requireAuth, requirePasswordChanged } from "../middleware/auth.js";

export const commentsRouter = Router({ mergeParams: true });

// GET /api/tickets/:id/comments - Retrieve Public Comments
commentsRouter.get("/:id/comments", requireAuth, requirePasswordChanged, async (req: Request, res: Response) => {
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

    // Role check: Requesters can only access comments on tickets they own
    if (req.user!.role === "REQUESTER" && ticket.requesterId !== req.user!.id) {
      return res.status(403).json({
        error: "Forbidden",
        message: "Access denied: you can only view comments on your own tickets.",
      });
    }

    const comments = await prisma.publicComment.findMany({
      where: { ticketId },
      include: {
        author: { select: { id: true, fullName: true, role: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    res.status(200).json(comments);
  } catch (err) {
    console.error("Error retrieving public comments:", err);
    res.status(500).json({ error: "InternalServerError", message: "Failed to retrieve comments" });
  }
});

// POST /api/tickets/:id/comments - Post a Public Comment
commentsRouter.post("/:id/comments", requireAuth, requirePasswordChanged, async (req: Request, res: Response) => {
  try {
    const ticketId = parseInt(req.params.id, 10);
    if (isNaN(ticketId)) {
      return res.status(400).json({ error: "BadRequest", message: "Invalid ticket ID" });
    }

    const { content } = req.body || {};
    const trimmed = typeof content === "string" ? content.trim() : "";
    if (!trimmed || trimmed.length < 1 || trimmed.length > 1000) {
      return res.status(400).json({
        error: "BadRequest",
        message: "Comment content must be between 1 and 1000 characters and cannot be empty.",
      });
    }

    const prisma = getPrisma();
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) {
      return res.status(404).json({ error: "NotFound", message: "Ticket not found" });
    }

    // Role check: Requesters can only comment on tickets they own
    if (req.user!.role === "REQUESTER" && ticket.requesterId !== req.user!.id) {
      return res.status(403).json({
        error: "Forbidden",
        message: "Access denied: you can only comment on your own tickets.",
      });
    }

    const comment = await prisma.publicComment.create({
      data: {
        ticketId,
        authorId: req.user!.id,
        content: trimmed,
      },
      include: {
        author: { select: { id: true, fullName: true, role: true } },
      },
    });

    res.status(201).json(comment);
  } catch (err) {
    console.error("Error creating public comment:", err);
    res.status(500).json({ error: "InternalServerError", message: "Failed to create comment" });
  }
});
