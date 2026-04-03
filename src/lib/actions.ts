import { Prisma } from "@prisma/client";

import { sendEmailMessage } from "@/lib/email";
import { buildOutstandingMessage, type OutstandingPreview } from "@/lib/outstanding";
import { buildOutstandingPdf } from "@/lib/pdf";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppMessage } from "@/lib/whatsapp";

function toOutstandingPreview(items: Array<{
  id: number;
  billNumber: string;
  statementDate: Date;
  endDate: Date;
  amount: Prisma.Decimal;
}>) {
  return items.map(
    (item): OutstandingPreview => ({
      id: item.id,
      billNumber: item.billNumber,
      statementDate: item.statementDate,
      endDate: item.endDate,
      amount: Number(item.amount),
    }),
  );
}

function toPdfFileName(customerName: string) {
  const safeName = customerName.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `Outstanding-${safeName || "statement"}.pdf`;
}

export async function getDashboardData(input?: {
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  if (!process.env.DATABASE_URL) {
    return {
      customers: [],
      totalCustomers: 0,
      totalPages: 0,
      activePage: 1,
    };
  }

  const search = input?.search?.trim() ?? "";
  const pageSize = input?.pageSize ?? 20;
  const activePage = Math.max(input?.page ?? 1, 1);
  const where: Prisma.CustomerWhereInput = search
    ? {
        OR: [
          { name: { contains: search } },
          { customerCode: { contains: search } },
          { village: { contains: search } },
          { phoneNumber: { contains: search } },
          { whatsappNumber: { contains: search } },
          { email: { contains: search } },
        ],
      }
    : {};

  const totalCustomers = await prisma.customer.count({ where });
  const totalPages = totalCustomers === 0 ? 0 : Math.ceil(totalCustomers / pageSize);
  const normalizedPage = totalPages === 0 ? 1 : Math.min(activePage, totalPages);

  const customers = await prisma.customer.findMany({
    where,
    include: {
      outstandingItems: {
        where: { isSettled: false },
        orderBy: { statementDate: "asc" },
      },
      settlements: {
        orderBy: { paymentDate: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
    skip: (normalizedPage - 1) * pageSize,
    take: pageSize,
  });

  return {
    customers: customers.map((customer) => ({
      ...customer,
      interestRate: Number(customer.interestRate),
      outstandingItems: customer.outstandingItems.map((item) => ({
        ...item,
        amount: Number(item.amount),
      })),
      settlements: customer.settlements.map((settlement) => ({
        ...settlement,
        amount: Number(settlement.amount),
      })),
    })),
    totalCustomers,
    totalPages,
    activePage: normalizedPage,
  };
}

export async function createCustomerWithItems(input: {
  name: string;
  customerCode?: string;
  village?: string;
  phoneNumber: string;
  whatsappNumber: string;
  email?: string;
  interestRate: number;
}) {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured yet.");
  }

  return prisma.customer.create({
    data: {
      name: input.name,
      customerCode: input.customerCode || null,
      village: input.village || null,
      phoneNumber: input.phoneNumber,
      whatsappNumber: input.whatsappNumber,
      email: input.email || null,
      interestRate: new Prisma.Decimal(input.interestRate),
    },
  });
}

export async function getCustomerOptions() {
  if (!process.env.DATABASE_URL) {
    return [];
  }

  const customers = await prisma.customer.findMany({
    select: {
      id: true,
      name: true,
      customerCode: true,
    },
    orderBy: { name: "asc" },
  });

  return customers;
}

export async function createOutstandingItem(input: {
  customerId: number;
  statementDate: string;
  billNumber: string;
  amount: number;
}) {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured yet.");
  }

  if (!input.billNumber.trim()) {
    throw new Error("Bill ID is required.");
  }

  const existingCustomer = await prisma.customer.findUnique({
    where: { id: input.customerId },
    select: { id: true },
  });

  if (!existingCustomer) {
    throw new Error("Customer not found.");
  }

  const today = new Date();

  return prisma.outstandingItem.create({
    data: {
      customerId: input.customerId,
      statementDate: new Date(input.statementDate),
      billNumber: input.billNumber.trim(),
      amount: new Prisma.Decimal(input.amount),
      endDate: today,
    },
  });
}

export async function createSettlement(input: {
  customerId: number;
  amount: number;
  paymentDate: string;
  remarks?: string;
}) {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured yet.");
  }

  if (!input.customerId || Number.isNaN(input.amount) || input.amount <= 0 || !input.paymentDate.trim()) {
    throw new Error("Customer, payment date, and a valid settled amount are required.");
  }

  const existingCustomer = await prisma.customer.findUnique({
    where: { id: input.customerId },
    select: { id: true },
  });

  if (!existingCustomer) {
    throw new Error("Customer not found.");
  }

  return prisma.settlement.create({
    data: {
      customerId: input.customerId,
      amount: new Prisma.Decimal(input.amount),
      paymentDate: new Date(input.paymentDate),
      remarks: input.remarks?.trim() || null,
    },
  });
}

export async function markOutstandingItemSettled(id: number) {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured yet.");
  }

  return prisma.outstandingItem.update({
    where: { id },
    data: {
      isSettled: true,
      settledAt: new Date(),
    },
  });
}

export async function sendCustomerOutstandingMessage(customerId: number): Promise<{ skipped: false; sid: string }> {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured yet.");
  }

  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    include: {
      outstandingItems: {
        where: { isSettled: false },
        orderBy: { statementDate: "asc" },
      },
      settlements: true,
    },
  });

  if (!customer) {
    throw new Error("Customer not found");
  }

  const items = toOutstandingPreview(customer.outstandingItems);
  const body = buildOutstandingMessage({
    customerName: customer.name,
    village: customer.village,
    interestRate: Number(customer.interestRate),
    items,
    settledAmount: customer.settlements.reduce((sum, settlement) => sum + Number(settlement.amount), 0),
  });

  const result = await sendWhatsAppMessage(customer.whatsappNumber, body);

  if (result.skipped) {
    throw new Error(result.reason);
  }

  if (!result.sid) {
    throw new Error("WhatsApp provider did not return a message id.");
  }

  return {
    skipped: false,
    sid: result.sid,
  };
}

export async function sendCustomerOutstandingEmail(customerId: number): Promise<{ skipped: false; messageId: string }> {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured yet.");
  }

  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    include: {
      outstandingItems: {
        where: { isSettled: false },
        orderBy: { statementDate: "asc" },
      },
      settlements: true,
    },
  });

  if (!customer) {
    throw new Error("Customer not found");
  }

  if (!customer.email) {
    throw new Error("Customer email is not set.");
  }

  const items = toOutstandingPreview(customer.outstandingItems);
  const pdfBuffer = await buildOutstandingPdf({
    customerName: customer.name,
    village: customer.village,
    interestRate: Number(customer.interestRate),
    items,
    settledAmount: customer.settlements.reduce((sum, settlement) => sum + Number(settlement.amount), 0),
  });

  const result = await sendEmailMessage(
    customer.email,
    `Outstanding statement for ${customer.name}`,
    `Please find the attached outstanding statement PDF for ${customer.name}.`,
    [
      {
        filename: toPdfFileName(customer.name),
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  );

  if (result.skipped) {
    throw new Error(result.reason);
  }

  if (!result.messageId) {
    throw new Error("Email provider did not return a message id.");
  }

  return {
    skipped: false,
    messageId: result.messageId,
  };
}

export async function sendDailyOutstandingMessages() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured yet.");
  }

  const customers = await prisma.customer.findMany({
    include: {
      outstandingItems: {
        where: { isSettled: false },
        orderBy: { statementDate: "asc" },
      },
      settlements: true,
    },
  });

  const results = [];

  for (const customer of customers) {
    if (customer.outstandingItems.length === 0) {
      continue;
    }

    const items = toOutstandingPreview(customer.outstandingItems);
    const body = buildOutstandingMessage({
      customerName: customer.name,
      village: customer.village,
      interestRate: Number(customer.interestRate),
      items,
      settledAmount: customer.settlements.reduce((sum, settlement) => sum + Number(settlement.amount), 0),
    });

    const whatsappResponse = await sendWhatsAppMessage(customer.whatsappNumber, body);
    const emailResponse = customer.email
      ? await sendEmailMessage(
          customer.email,
          `Outstanding statement for ${customer.name}`,
          `Please find the attached outstanding statement PDF for ${customer.name}.`,
          [
            {
              filename: toPdfFileName(customer.name),
              content: await buildOutstandingPdf({
                customerName: customer.name,
                village: customer.village,
                interestRate: Number(customer.interestRate),
                items,
                settledAmount: customer.settlements.reduce((sum, settlement) => sum + Number(settlement.amount), 0),
              }),
              contentType: "application/pdf",
            },
          ],
        )
      : { skipped: true, reason: "Customer email is not set." };

    results.push({
      customerId: customer.id,
      customerName: customer.name,
      whatsappResponse,
      emailResponse,
    });
  }

  return results;
}
