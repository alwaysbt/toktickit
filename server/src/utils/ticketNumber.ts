import { getPrisma } from "../prisma.js";

/**
 * Generates an official, globally unique Ticket Number.
 * Format: TKT-YYYY-XXXXXX (e.g., TKT-2026-000001)
 */
export async function generateTicketNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const yearPrefix = `TKT-${currentYear}-`;

  // Find the highest ticket number created in the current year
  const lastTicket = await getPrisma().ticket.findFirst({
    where: {
      ticketNumber: {
        startsWith: yearPrefix,
      },
    },
    orderBy: {
      id: "desc",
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

  const paddedSequence = String(nextSequence).padStart(6, "0");
  return `${yearPrefix}${paddedSequence}`;
}
