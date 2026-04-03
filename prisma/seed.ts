import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const customers = [
  {
    name: "GIRIJA REDDY 169",
    customerCode: "GIRIJA-169",
    village: "VADDATTI",
    phoneNumber: "9999999999",
    whatsappNumber: "919999999999",
    email: "girija@example.com",
    interestRate: 5.25,
    bills: [
      { statementDate: "2024-03-31", billNumber: "OLD", amount: 797063, endDate: "2025-07-31" },
      { statementDate: "2024-10-02", billNumber: "F-175", amount: 42450, endDate: "2025-07-31" },
      { statementDate: "2025-01-15", billNumber: "F-244", amount: 68500, endDate: "2025-08-15" },
    ],
  },
  {
    name: "RAVI KUMAR 102",
    customerCode: "RAVI-102",
    village: "MALLAPUR",
    phoneNumber: "9880011223",
    whatsappNumber: "919880011223",
    email: "ravi@example.com",
    interestRate: 4.75,
    bills: [
      { statementDate: "2024-06-10", billNumber: "RK-101", amount: 125000, endDate: "2025-06-30" },
      { statementDate: "2024-09-22", billNumber: "RK-148", amount: 78500, endDate: "2025-07-30" },
      { statementDate: "2025-02-08", billNumber: "RK-211", amount: 34200, endDate: "2025-08-31" },
    ],
  },
  {
    name: "SOWMYA TRADERS",
    customerCode: "SOW-301",
    village: "KOTHAPET",
    phoneNumber: "9876543210",
    whatsappNumber: "919876543210",
    email: "sowmya@example.com",
    interestRate: 6.0,
    bills: [
      { statementDate: "2024-04-01", billNumber: "ST-001", amount: 210000, endDate: "2025-05-31" },
      { statementDate: "2024-12-11", billNumber: "ST-114", amount: 91500, endDate: "2025-08-10" },
    ],
  },
  {
    name: "ANIL REDDY FARMS",
    customerCode: "ANIL-450",
    village: "CHINNA THANDA",
    phoneNumber: "9701234567",
    whatsappNumber: "919701234567",
    email: "anil@example.com",
    interestRate: 5.5,
    bills: [
      { statementDate: "2024-05-18", billNumber: "AR-018", amount: 56000, endDate: "2025-05-20" },
      { statementDate: "2024-08-09", billNumber: "AR-067", amount: 132500, endDate: "2025-07-20" },
      { statementDate: "2025-01-29", billNumber: "AR-142", amount: 47500, endDate: "2025-09-15" },
      { statementDate: "2025-03-03", billNumber: "AR-155", amount: 28900, endDate: "2025-09-30" },
    ],
  },
  {
    name: "LAKSHMI AGENCIES",
    customerCode: "LAK-212",
    village: "RAMAPURAM",
    phoneNumber: "9123456780",
    whatsappNumber: "919123456780",
    email: "lakshmi@example.com",
    interestRate: 4.5,
    bills: [
      { statementDate: "2024-07-07", billNumber: "LA-052", amount: 89000, endDate: "2025-06-25" },
      { statementDate: "2024-11-25", billNumber: "LA-118", amount: 154000, endDate: "2025-08-05" },
    ],
  },
  {
    name: "VENKAT SAI MART",
    customerCode: "VSM-118",
    village: "NARSAMPET",
    phoneNumber: "9012345678",
    whatsappNumber: "919012345678",
    email: "venkat@example.com",
    interestRate: 5.0,
    bills: [
      { statementDate: "2024-02-14", billNumber: "VS-011", amount: 45000, endDate: "2025-04-30" },
      { statementDate: "2024-10-18", billNumber: "VS-089", amount: 119500, endDate: "2025-07-28" },
      { statementDate: "2025-02-14", billNumber: "VS-132", amount: 61000, endDate: "2025-09-10" },
    ],
  },
  {
    name: "PADMA FERTILIZERS",
    customerCode: "PAD-501",
    village: "MULUGU",
    phoneNumber: "9001102201",
    whatsappNumber: "919001102201",
    email: "padma@example.com",
    interestRate: 5.1,
    bills: [
      { statementDate: "2024-08-05", billNumber: "PF-071", amount: 97500, endDate: "2025-07-15" },
      { statementDate: "2024-12-19", billNumber: "PF-128", amount: 64200, endDate: "2025-09-01" },
      { statementDate: "2025-02-25", billNumber: "PF-166", amount: 38400, endDate: "2025-09-25" },
    ],
  },
  {
    name: "SRINIVAS SEEDS DEPOT",
    customerCode: "SSD-224",
    village: "JANGAON",
    phoneNumber: "9001102202",
    whatsappNumber: "919001102202",
    email: "srinivas@example.com",
    interestRate: 4.9,
    bills: [
      { statementDate: "2024-05-11", billNumber: "SD-034", amount: 158000, endDate: "2025-06-12" },
      { statementDate: "2024-11-07", billNumber: "SD-117", amount: 72650, endDate: "2025-08-22" },
    ],
  },
  {
    name: "MEGHANA CROP CARE",
    customerCode: "MCC-318",
    village: "PARKAL",
    phoneNumber: "9001102203",
    whatsappNumber: "919001102203",
    email: "meghana@example.com",
    interestRate: 5.85,
    bills: [
      { statementDate: "2024-06-14", billNumber: "MC-041", amount: 86400, endDate: "2025-06-20" },
      { statementDate: "2024-09-29", billNumber: "MC-096", amount: 121300, endDate: "2025-08-02" },
      { statementDate: "2025-03-05", billNumber: "MC-173", amount: 55800, endDate: "2025-10-01" },
    ],
  },
  {
    name: "KIRAN AGRO TRADERS",
    customerCode: "KAT-412",
    village: "WARDHANNAPET",
    phoneNumber: "9001102204",
    whatsappNumber: "919001102204",
    email: "kiran@example.com",
    interestRate: 5.4,
    bills: [
      { statementDate: "2024-07-21", billNumber: "KA-058", amount: 132000, endDate: "2025-07-11" },
      { statementDate: "2024-12-28", billNumber: "KA-139", amount: 48950, endDate: "2025-09-05" },
    ],
  },
  {
    name: "JYOTHI FARM SUPPLIES",
    customerCode: "JFS-533",
    village: "HANAMKONDA",
    phoneNumber: "9001102205",
    whatsappNumber: "919001102205",
    email: "jyothi@example.com",
    interestRate: 4.65,
    bills: [
      { statementDate: "2024-04-18", billNumber: "JF-022", amount: 74300, endDate: "2025-05-18" },
      { statementDate: "2024-10-12", billNumber: "JF-101", amount: 99800, endDate: "2025-07-29" },
      { statementDate: "2025-01-31", billNumber: "JF-149", amount: 45600, endDate: "2025-09-18" },
    ],
  },
  {
    name: "RAJU PESTICIDES",
    customerCode: "RJP-640",
    village: "MAHABUBABAD",
    phoneNumber: "9001102206",
    whatsappNumber: "919001102206",
    email: "raju@example.com",
    interestRate: 5.95,
    bills: [
      { statementDate: "2024-03-22", billNumber: "RP-017", amount: 183500, endDate: "2025-05-02" },
      { statementDate: "2024-08-30", billNumber: "RP-073", amount: 51200, endDate: "2025-07-21" },
      { statementDate: "2025-02-17", billNumber: "RP-151", amount: 69000, endDate: "2025-09-28" },
    ],
  },
];

async function main() {
  const reset = process.argv.includes("--reset");

  if (reset) {
    await prisma.settlement.deleteMany();
    await prisma.outstandingItem.deleteMany();
    await prisma.customer.deleteMany();
    console.log("Existing data cleared because --reset was passed.");
  }

  let createdCustomers = 0;
  let createdBills = 0;

  for (const customer of customers) {
    let existingCustomer = await prisma.customer.findUnique({
      where: { customerCode: customer.customerCode },
      select: { id: true, name: true },
    });

    if (!existingCustomer) {
      existingCustomer = await prisma.customer.create({
        data: {
          name: customer.name,
          customerCode: customer.customerCode,
          village: customer.village,
          phoneNumber: customer.phoneNumber,
          whatsappNumber: customer.whatsappNumber,
          email: customer.email,
          interestRate: customer.interestRate,
        },
        select: { id: true, name: true },
      });

      createdCustomers += 1;
      console.log(`Created customer ${existingCustomer.name}`);
    }

    for (const bill of customer.bills) {
      const existingBill = await prisma.outstandingItem.findFirst({
        where: {
          customerId: existingCustomer.id,
          billNumber: bill.billNumber,
        },
        select: { id: true },
      });

      if (existingBill) {
        continue;
      }

      await prisma.outstandingItem.create({
        data: {
          customerId: existingCustomer.id,
          statementDate: new Date(bill.statementDate),
          billNumber: bill.billNumber,
          amount: bill.amount,
          endDate: new Date(bill.endDate),
        },
      });

      createdBills += 1;
    }
  }

  const customerCount = await prisma.customer.count();
  const billCount = await prisma.outstandingItem.count();
  console.log(
    `Done. Added ${createdCustomers} customers and ${createdBills} bills. Totals now: ${customerCount} customers, ${billCount} bills.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
