import { Router, Request, Response } from "express";
import { getPrisma } from "../prisma.js";
import { requireAuth, requirePasswordChanged, requireRole } from "../middleware/auth.js";

export const dashboardRouter = Router();

// GET /api/dashboard/requester - Authoritative metrics strictly for current requester
dashboardRouter.get(
  "/requester",
  requireAuth,
  requirePasswordChanged,
  async (req: Request, res: Response) => {
    try {
      const prisma = getPrisma();
      const userId = req.user!.id;

      // Calculate authoritative counters for current requester
      const [
        openTickets,
        inProgress,
        waitingForRequester,
        recentlyResolved,
        closed,
        recentTickets,
      ] = await Promise.all([
        prisma.ticket.count({
          where: {
            requesterId: userId,
            currentStatus: { in: ["New", "Open", "In Progress", "Waiting for Requester", "Reopened"] },
          },
        }),
        prisma.ticket.count({
          where: {
            requesterId: userId,
            currentStatus: "In Progress",
          },
        }),
        prisma.ticket.count({
          where: {
            requesterId: userId,
            currentStatus: "Waiting for Requester",
          },
        }),
        prisma.ticket.count({
          where: {
            requesterId: userId,
            currentStatus: "Resolved",
          },
        }),
        prisma.ticket.count({
          where: {
            requesterId: userId,
            currentStatus: "Closed",
          },
        }),
        prisma.ticket.findMany({
          where: { requesterId: userId },
          orderBy: { updatedAt: "desc" },
          take: 5,
          select: {
            id: true,
            ticketNumber: true,
            summary: true,
            currentStatus: true,
            requestedPriority: true,
            updatedAt: true,
          },
        }),
      ]);

      return res.status(200).json({
        metrics: {
          openTickets,
          inProgress,
          waitingForRequester,
          recentlyResolved,
          closed,
        },
        recentTickets: recentTickets.map((t) => ({
          ...t,
          updatedAt: t.updatedAt.toISOString(),
        })),
      });
    } catch (err) {
      console.error("Error fetching requester dashboard:", err);
      return res.status(500).json({
        error: "InternalServerError",
        message: "Failed to fetch requester dashboard metrics",
      });
    }
  }
);

// GET /api/dashboard/staff - Operational metrics for IT Staff and Administrator
dashboardRouter.get(
  "/staff",
  requireAuth,
  requirePasswordChanged,
  requireRole("IT_STAFF", "ADMINISTRATOR"),
  async (req: Request, res: Response) => {
    try {
      const prisma = getPrisma();
      const userId = req.user!.id;
      const isAdmin = req.user!.role === "ADMINISTRATOR";

      // 1. Unassigned active tickets (needs owner)
      const unassigned = await prisma.ticket.count({
        where: {
          ownerId: null,
          currentStatus: { notIn: ["Closed", "Cancelled"] },
        },
      });

      // 2. My assigned active tickets
      const myAssigned = await prisma.ticket.count({
        where: {
          ownerId: userId,
          currentStatus: { notIn: ["Closed", "Cancelled"] },
        },
      });

      // 3. Status breakdown
      const [statusNew, statusOpen, statusInProgress, statusWaiting, statusResolved] =
        await Promise.all([
          prisma.ticket.count({ where: { currentStatus: "New" } }),
          prisma.ticket.count({ where: { currentStatus: "Open" } }),
          prisma.ticket.count({ where: { currentStatus: "In Progress" } }),
          prisma.ticket.count({ where: { currentStatus: "Waiting for Requester" } }),
          prisma.ticket.count({ where: { currentStatus: "Resolved" } }),
        ]);

      // 4. Priority breakdown (effective IT priority)
      const [pCritical, pHigh, pMedium, pLow] = await Promise.all([
        prisma.ticket.count({ where: { itPriority: "CRITICAL" } }),
        prisma.ticket.count({ where: { itPriority: "HIGH" } }),
        prisma.ticket.count({ where: { itPriority: "MEDIUM" } }),
        prisma.ticket.count({ where: { itPriority: "LOW" } }),
      ]);

      // 5. Recent queue activity (top 5 across queue)
      const recentTickets = await prisma.ticket.findMany({
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: {
          id: true,
          ticketNumber: true,
          summary: true,
          currentStatus: true,
          itPriority: true,
          requestedPriority: true,
          updatedAt: true,
          owner: {
            select: {
              id: true,
              fullName: true,
            },
          },
        },
      });

      // 6. Administrator metrics extension
      let adminMetrics = undefined;
      if (isAdmin) {
        const [totalUsers, activeStaff, activeRequesters] = await Promise.all([
          prisma.user.count(),
          prisma.user.count({ where: { role: "IT_STAFF", isActive: true } }),
          prisma.user.count({ where: { role: "REQUESTER", isActive: true } }),
        ]);

        adminMetrics = {
          totalUsers,
          activeStaff,
          activeRequesters,
        };
      }

      return res.status(200).json({
        metrics: {
          unassigned,
          myAssigned,
          byStatus: {
            New: statusNew,
            Open: statusOpen,
            InProgress: statusInProgress,
            WaitingForRequester: statusWaiting,
            Resolved: statusResolved,
          },
          byPriority: {
            CRITICAL: pCritical,
            HIGH: pHigh,
            MEDIUM: pMedium,
            LOW: pLow,
          },
        },
        recentTickets: recentTickets.map((t) => ({
          ...t,
          updatedAt: t.updatedAt.toISOString(),
        })),
        ...(adminMetrics ? { adminMetrics } : {}),
      });
    } catch (err) {
      console.error("Error fetching staff dashboard:", err);
      return res.status(500).json({
        error: "InternalServerError",
        message: "Failed to fetch staff dashboard metrics",
      });
    }
  }
);
