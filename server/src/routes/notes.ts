import { Router, Request, Response } from "express";
import { getPrisma } from "../prisma.js";
import { requireAuth, requirePasswordChanged, requireRole } from "../middleware/auth.js";

export const notesRouter = Router({ mergeParams: true });

// GET /api/tickets/:id/notes - Retrieve Internal Notes
notesRouter.get(
  "/:id/notes",
  requireAuth,
  requirePasswordChanged,
  requireRole("IT_STAFF", "ADMINISTRATOR"),
  async (req: Request, res: Response) => {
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

    const notes = await prisma.internalNote.findMany({
      where: { ticketId },
      include: {
        author: { select: { id: true, fullName: true, role: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    res.status(200).json(notes);
  } catch (err) {
    console.error("Error retrieving internal notes:", err);
    res.status(500).json({ error: "InternalServerError", message: "Failed to retrieve internal notes" });
  }
});

// POST /api/tickets/:id/notes - Post an Internal Note
notesRouter.post(
  "/:id/notes",
  requireAuth,
  requirePasswordChanged,
  requireRole("IT_STAFF", "ADMINISTRATOR"),
  async (req: Request, res: Response) => {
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
        message: "Internal note content must be between 1 and 1000 characters and cannot be empty.",
      });
    }

    const prisma = getPrisma();
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) {
      return res.status(404).json({ error: "NotFound", message: "Ticket not found" });
    }

    const note = await prisma.internalNote.create({
      data: {
        ticketId,
        authorId: req.user!.id,
        content: trimmed,
      },
      include: {
        author: { select: { id: true, fullName: true, role: true } },
      },
    });

    res.status(201).json(note);
  } catch (err) {
    console.error("Error creating internal note:", err);
    res.status(500).json({ error: "InternalServerError", message: "Failed to create internal note" });
  }
});
