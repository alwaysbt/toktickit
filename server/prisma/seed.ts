import { getPrisma } from "../src/prisma.js";
import { hashPassword } from "../src/utils/password.js";
import type { Role, Priority } from "@prisma/client";

const CATEGORIES = [
  "Account and Access",
  "Hardware",
  "Software",
  "Network",
];

const RELATED_SYSTEMS = [
  { name: "Email", description: "Corporate Outlook / Exchange" },
  { name: "Campus Wi-Fi", description: "Campus wireless network access" },
  { name: "VPN", description: "Remote access VPN" },
  { name: "LEB2 App", description: "Learning environment platform" },
  { name: "Grade Submission App", description: "Faculty grade submission system" },
  { name: "Printer", description: "Office network printers" },
  { name: "Corporate Laptop", description: "Assigned laptop hardware & OS" },
];

interface SeedUser {
  email: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  mustChangePassword?: boolean;
}

const SEED_USERS: SeedUser[] = [
  // Active Requesters (4)
  { email: "jennifer.anderson@toktickit.com", fullName: "Jennifer Anderson", role: "REQUESTER", isActive: true },
  { email: "sarah.johnson@toktickit.com", fullName: "Sarah Johnson", role: "REQUESTER", isActive: true },
  { email: "emily.davis@toktickit.com", fullName: "Emily Davis", role: "REQUESTER", isActive: true },
  { email: "amanda.clark@toktickit.com", fullName: "Amanda Clark", role: "REQUESTER", isActive: true },
  // Inactive Requester (1)
  { email: "alex.rivera@toktickit.com", fullName: "Alex Rivera", role: "REQUESTER", isActive: false },

  // Active IT Staff (3)
  { email: "michael.brown@toktickit.com", fullName: "Michael Brown", role: "IT_STAFF", isActive: true },
  { email: "david.lee@toktickit.com", fullName: "David Lee", role: "IT_STAFF", isActive: true },
  { email: "lisa.martinez@toktickit.com", fullName: "Lisa Martinez", role: "IT_STAFF", isActive: true },
  // Inactive IT Staff (1)
  { email: "kevin.patel@toktickit.com", fullName: "Kevin Patel", role: "IT_STAFF", isActive: false },

  // Active Administrator (1)
  { email: "alex.thompson@toktickit.com", fullName: "Alex Thompson", role: "ADMINISTRATOR", isActive: true },
  { email: "john.smith@toktickit.com", fullName: "John Smith", role: "ADMINISTRATOR", isActive: true },

  // User requiring initial password change (for testing first-login flow)
  { email: "newuser.initial@toktickit.com", fullName: "New User Initial", role: "REQUESTER", isActive: true, mustChangePassword: true },
];

async function main() {
  const prisma = getPrisma();
  const defaultPasswordHash = await hashPassword("Password123!");

  // 1. Seed Categories
  for (const name of CATEGORIES) {
    await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }
  console.log("Categories seeded successfully.");

  // 2. Seed Related Systems
  for (const system of RELATED_SYSTEMS) {
    await prisma.relatedSystem.upsert({
      where: { name: system.name },
      update: { description: system.description },
      create: system,
    });
  }
  console.log("Related Systems seeded successfully.");

  // 3. Seed Users (with hashed passwords)
  const userMap = new Map<string, number>();
  for (const u of SEED_USERS) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        fullName: u.fullName,
        role: u.role,
        isActive: u.isActive,
        mustChangePassword: u.mustChangePassword ?? false,
      },
      create: {
        email: u.email,
        fullName: u.fullName,
        passwordHash: defaultPasswordHash,
        role: u.role,
        isActive: u.isActive,
        mustChangePassword: u.mustChangePassword ?? false,
      },
    });
    userMap.set(u.email, user.id);
  }
  console.log("Users seeded successfully.");

  // 4. Seed Legacy RequesterUser (for backwards compatibility)
  for (const u of SEED_USERS.filter((x) => x.role === "REQUESTER")) {
    await prisma.requesterUser.upsert({
      where: { email: u.email },
      update: {
        name: u.fullName,
        isActive: u.isActive,
      },
      create: {
        name: u.fullName,
        email: u.email,
        department: "General",
        isActive: u.isActive,
      },
    });
  }

  // 5. Seed Realistic Tickets with ownership and status distribution
  const jenniferId = userMap.get("jennifer.anderson@toktickit.com");
  const sarahId = userMap.get("sarah.johnson@toktickit.com");
  const michaelStaffId = userMap.get("michael.brown@toktickit.com");
  const davidStaffId = userMap.get("david.lee@toktickit.com");
  const lisaStaffId = userMap.get("lisa.martinez@toktickit.com");

  const catHardware = await prisma.category.findUnique({ where: { name: "Hardware" } });
  const catNetwork = await prisma.category.findUnique({ where: { name: "Network" } });
  const sysLaptop = await prisma.relatedSystem.findUnique({ where: { name: "Corporate Laptop" } });
  const sysWifi = await prisma.relatedSystem.findUnique({ where: { name: "Campus Wi-Fi" } });

  if (jenniferId && catHardware && sysLaptop && michaelStaffId) {
    const tkt1 = await prisma.ticket.upsert({
      where: { ticketNumber: "TKT-2026-000101" },
      update: {
        ownerId: michaelStaffId,
      },
      create: {
        ticketNumber: "TKT-2026-000101",
        requesterId: jenniferId,
        ownerId: michaelStaffId,
        categoryId: catHardware.id,
        relatedSystemId: sysLaptop.id,
        summary: "Laptop battery drains quickly under light load",
        description: "My laptop discharges completely within 45 minutes of normal typing and browsing.",
        requestedPriority: "MEDIUM" as Priority,
        itPriority: "HIGH" as Priority,
        currentStatus: "In Progress",
        requesterResolved: false,
      },
    });

    // Seed sample public comment and internal note
    const commentCount = await prisma.publicComment.count({ where: { ticketId: tkt1.id } });
    if (commentCount === 0) {
      await prisma.publicComment.create({
        data: {
          ticketId: tkt1.id,
          authorId: michaelStaffId,
          content: "We have received your laptop issue and ordered a replacement battery from IT storage.",
        },
      });
      await prisma.internalNote.create({
        data: {
          ticketId: tkt1.id,
          authorId: michaelStaffId,
          content: "Battery model OEM-5590. Tech service order #BAT-2026-11.",
        },
      });
    }
  }

  if (sarahId && catNetwork && sysWifi && lisaStaffId) {
    await prisma.ticket.upsert({
      where: { ticketNumber: "TKT-2026-000102" },
      update: {},
      create: {
        ticketNumber: "TKT-2026-000102",
        requesterId: sarahId,
        ownerId: lisaStaffId,
        categoryId: catNetwork.id,
        relatedSystemId: sysWifi.id,
        summary: "Cannot connect to campus Wi-Fi in Engineering Building 3",
        description: "Authentication loop occurs when attempting to join the eduroam network.",
        requestedPriority: "HIGH" as Priority,
        itPriority: "HIGH" as Priority,
        currentStatus: "Waiting for Requester",
        requesterResolved: false,
      },
    });
  }

  console.log("Sample tickets, comments, and notes seeded successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await getPrisma().$disconnect();
  });
