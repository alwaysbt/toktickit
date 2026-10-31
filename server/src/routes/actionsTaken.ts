import { Router, Request, Response } from "express";
import { getPrisma } from "../prisma.js";
import { requireAuth, requirePasswordChanged, requireRole } from "../middleware/auth.js";

export const actionsTakenRouter = Router({ mergeParams: true });

// ---------------------------------------------------------------------------
// GET /api/tickets/:id/actions-taken - List Actions Taken for a Ticket
// ---------------------------------------------------------------------------
actionsTakenRouter.get(
  "/:id/actions-taken",
  requireAuth,
  requirePasswordChanged,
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

      // Requesters can only view Actions Taken on their own tickets (AC-04 / BR-06)
      if (req.user!.role === "REQUESTER" && ticket.requesterId !== req.user!.id) {
        return res.status(403).json({
          error: "Forbidden",
          message: "Access denied: you can only view actions taken on tickets you own.",
        });
      }

      const actions = await prisma.actionTaken.findMany({
        where: { ticketId },
        include: {
          performedBy: {
            select: { id: true, fullName: true, email: true, role: true },
          },
        },
        orderBy: { actionDateTime: "asc" },
      });

      return res.status(200).json(actions);
    } catch (err) {
      console.error("Error retrieving actions taken:", err);
      return res.status(500).json({ error: "InternalServerError", message: "Failed to retrieve actions taken" });
    }
  }
);

// ---------------------------------------------------------------------------
// POST /api/tickets/:id/actions-taken - Record a New Action Taken
// ---------------------------------------------------------------------------
actionsTakenRouter.post(
  "/:id/actions-taken",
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

      const {
        actionDescription,
        result,
        followUpRequired,
        followUpNote,
        attachmentNotes,
        actionDateTime,
      } = req.body || {};

      const details: { field: string; message: string }[] = [];

      // Validate Action Description (5 - 2000 chars)
      const descTrimmed = typeof actionDescription === "string" ? actionDescription.trim() : "";
      if (!descTrimmed || descTrimmed.length < 5 || descTrimmed.length > 2000) {
        details.push({
          field: "actionDescription",
          message: "Action description is required and must be between 5 and 2000 characters.",
        });
      }

      // Validate Result (3 - 1000 chars)
      const resultTrimmed = typeof result === "string" ? result.trim() : "";
      if (!resultTrimmed || resultTrimmed.length < 3 || resultTrimmed.length > 1000) {
        details.push({
          field: "result",
          message: "Action result is required and must be between 3 and 1000 characters.",
        });
      }

      // Validate Follow-Up Required & Note (BR-04 / AC-02)
      const isFollowUp = Boolean(followUpRequired);
      const noteTrimmed = typeof followUpNote === "string" ? followUpNote.trim() : "";

      if (isFollowUp) {
        if (!noteTrimmed || noteTrimmed.length < 3 || noteTrimmed.length > 1000) {
          details.push({
            field: "followUpNote",
            message: "A follow-up note (3 to 1000 characters) is required when follow-up is indicated.",
          });
        }
      }

      if (details.length > 0) {
        return res.status(400).json({
          error: "ValidationError",
          message: "One or more fields failed validation",
          details,
        });
      }

      let parsedDate = new Date();
      if (actionDateTime) {
        const d = new Date(actionDateTime);
        if (!isNaN(d.getTime())) {
          parsedDate = d;
        }
      }

      const attachmentNotesTrimmed =
        typeof attachmentNotes === "string" && attachmentNotes.trim().length > 0
          ? attachmentNotes.trim().slice(0, 500)
          : null;

      const createdAction = await prisma.actionTaken.create({
        data: {
          ticketId,
          performedById: req.user!.id,
          actionDateTime: parsedDate,
          actionDescription: descTrimmed,
          result: resultTrimmed,
          followUpRequired: isFollowUp,
          followUpNote: isFollowUp ? noteTrimmed : null,
          attachmentNotes: attachmentNotesTrimmed,
        },
        include: {
          performedBy: {
            select: { id: true, fullName: true, email: true, role: true },
          },
        },
      });

      return res.status(201).json(createdAction);
    } catch (err) {
      console.error("Error creating action taken:", err);
      return res.status(500).json({ error: "InternalServerError", message: "Failed to record action taken" });
    }
  }
);

// ---------------------------------------------------------------------------
// PUT /api/tickets/:id/actions-taken/:actionId - Update an Action Taken
// ---------------------------------------------------------------------------
actionsTakenRouter.put(
  "/:id/actions-taken/:actionId",
  requireAuth,
  requirePasswordChanged,
  requireRole("IT_STAFF", "ADMINISTRATOR"),
  async (req: Request, res: Response) => {
    try {
      const ticketId = parseInt(req.params.id, 10);
      const actionId = parseInt(req.params.actionId, 10);

      if (isNaN(ticketId) || isNaN(actionId)) {
        return res.status(400).json({ error: "BadRequest", message: "Invalid ticket ID or action ID" });
      }

      const prisma = getPrisma();
      const existing = await prisma.actionTaken.findUnique({
        where: { id: actionId },
      });

      if (!existing || existing.ticketId !== ticketId) {
        return res.status(404).json({ error: "NotFound", message: "Action taken record not found" });
      }

      // Staff can only edit their own actions; Admin can edit any
      if (req.user!.role === "IT_STAFF" && existing.performedById !== req.user!.id) {
        return res.status(403).json({
          error: "Forbidden",
          message: "Access denied: only the original author or an Administrator can edit this action taken.",
        });
      }

      const {
        actionDescription,
        result,
        followUpRequired,
        followUpNote,
        attachmentNotes,
        actionDateTime,
      } = req.body || {};

      const details: { field: string; message: string }[] = [];

      const descTrimmed = typeof actionDescription === "string" ? actionDescription.trim() : "";
      if (!descTrimmed || descTrimmed.length < 5 || descTrimmed.length > 2000) {
        details.push({
          field: "actionDescription",
          message: "Action description is required and must be between 5 and 2000 characters.",
        });
      }

      const resultTrimmed = typeof result === "string" ? result.trim() : "";
      if (!resultTrimmed || resultTrimmed.length < 3 || resultTrimmed.length > 1000) {
        details.push({
          field: "result",
          message: "Action result is required and must be between 3 and 1000 characters.",
        });
      }

      const isFollowUp = Boolean(followUpRequired);
      const noteTrimmed = typeof followUpNote === "string" ? followUpNote.trim() : "";

      if (isFollowUp) {
        if (!noteTrimmed || noteTrimmed.length < 3 || noteTrimmed.length > 1000) {
          details.push({
            field: "followUpNote",
            message: "A follow-up note (3 to 1000 characters) is required when follow-up is indicated.",
          });
        }
      }

      if (details.length > 0) {
        return res.status(400).json({
          error: "ValidationError",
          message: "One or more fields failed validation",
          details,
        });
      }

      let parsedDate = existing.actionDateTime;
      if (actionDateTime) {
        const d = new Date(actionDateTime);
        if (!isNaN(d.getTime())) {
          parsedDate = d;
        }
      }

      const attachmentNotesTrimmed =
        typeof attachmentNotes === "string" && attachmentNotes.trim().length > 0
          ? attachmentNotes.trim().slice(0, 500)
          : null;

      const updated = await prisma.actionTaken.update({
        where: { id: actionId },
        data: {
          actionDateTime: parsedDate,
          actionDescription: descTrimmed,
          result: resultTrimmed,
          followUpRequired: isFollowUp,
          followUpNote: isFollowUp ? noteTrimmed : null,
          attachmentNotes: attachmentNotesTrimmed,
        },
        include: {
          performedBy: {
            select: { id: true, fullName: true, email: true, role: true },
          },
        },
      });

      return res.status(200).json(updated);
    } catch (err) {
      console.error("Error updating action taken:", err);
      return res.status(500).json({ error: "InternalServerError", message: "Failed to update action taken" });
    }
  }
);
