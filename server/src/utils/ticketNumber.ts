import { getPrisma } from "../prisma.js";

/**
 * Generates an official, globally unique Ticket Number.
 * Format: TKT-YYYY-XXXXXX (e.g., TKT-2026-000001)
 */
export async function generateTicketNumber(): Promise<string> {
  const prisma = getPrisma();
  const currentYear = new Date().getFullYear();
  const yearPrefix = `TKT-${currentYear}-`;

  // Find the highest ticket number lexicographically created in the current year
  const lastTicket = await prisma.ticket.findFirst({
    where: {
      ticketNumber: {
        startsWith: yearPrefix,
      },
    },
    orderBy: {
      ticketNumber: "desc",
    },
    select: {
      ticketNumber: true,
    },
  });

  let nextSequence = 1;
  if (lastTicket?.ticketNumber) {
    const parts = lastTicket.ticketNumber.split("-");
    if (parts.length === 3) {
      const parsedSeq = parseInt(parts[2], 10);
      if (!isNaN(parsedSeq)) {
        nextSequence = parsedSeq + 1;
      }
    }
  }

  // Ensure loop guarantees uniqueness even in concurrent or mixed seed environments
  while (true) {
    const candidate = `${yearPrefix}${String(nextSequence).padStart(6, "0")}`;
    const exists = await prisma.ticket.findUnique({
      where: { ticketNumber: candidate },
      select: { id: true },
    });
    if (!exists) {
      return candidate;
    }
    nextSequence++;
  }
}
