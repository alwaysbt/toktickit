import { getPrisma } from "../src/prisma.js";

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

const REQUESTERS = [
  {
    name: "Jennifer Anderson",
    email: "jennifer.anderson@example.com",
    department: "Marketing",
    isActive: true,
  },
  {
    name: "Michael Brown",
    email: "michael.brown@example.com",
    department: "Engineering",
    isActive: true,
  },
  {
    name: "Sarah Johnson",
    email: "sarah.johnson@example.com",
    department: "Finance",
    isActive: true,
  },
  {
    name: "David Lee",
    email: "david.lee@example.com",
    department: "Human Resources",
    isActive: true,
  },
  {
    name: "Inactive User",
    email: "inactive.user@example.com",
    department: "Operations",
    isActive: false,
  },
];

async function main() {
  const prisma = getPrisma();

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

  // 3. Seed Development Requesters
  for (const user of REQUESTERS) {
    await prisma.requesterUser.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        department: user.department,
        isActive: user.isActive,
      },
      create: user,
    });
  }
  console.log("Development Requesters seeded successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await getPrisma().$disconnect();
  });
