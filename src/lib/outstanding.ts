import { differenceInCalendarDays, format } from "date-fns";

type BaseItem = {
  amount: number;
  statementDate: Date;
};

export type OutstandingPreview = BaseItem & {
  id: number;
  billNumber: string;
  endDate: Date;
};

export type OutstandingTotals = {
  principal: number;
  interest: number;
  grossTotal: number;
  settledAmount: number;
  remainingBalance: number;
};

export function getOutstandingMetrics(
  item: BaseItem,
  annualInterestRate: number,
  today = new Date(),
) {
  const billDate = new Date(item.statementDate);
  const effectiveToday = new Date(today);
  const overdueDays = Math.max(differenceInCalendarDays(effectiveToday, billDate), 0);
  const overdueMonths = Number((overdueDays / 30).toFixed(2));
  const interestAmount = Number(
    ((item.amount * annualInterestRate * overdueDays) / (100 * 365)).toFixed(2),
  );
  const totalOutstanding = Number((item.amount + interestAmount).toFixed(2));

  return {
    overdueDays,
    overdueMonths,
    interestAmount,
    totalOutstanding,
    formattedAsOfDate: format(effectiveToday, "dd-MM-yyyy"),
  };
}

export function buildOutstandingMessage(args: {
  customerName: string;
  village?: string | null;
  interestRate: number;
  items: OutstandingPreview[];
  settledAmount?: number;
}) {
  const lines = [
    `Outstanding update for ${args.customerName}`,
    args.village ? `Village: ${args.village}` : undefined,
    `Interest rate: ${args.interestRate}% p.a.`,
    `Calculated up to: ${format(new Date(), "dd-MM-yyyy")}`,
    "",
  ].filter(Boolean) as string[];

  const totals = getOutstandingTotals(args.items, args.interestRate, args.settledAmount ?? 0);

  for (const item of args.items) {
    const metrics = getOutstandingMetrics(item, args.interestRate);

    lines.push(
      `${item.billNumber} | Bill: ${format(item.statementDate, "dd-MM-yyyy")} | Amount: Rs.${item.amount.toFixed(2)} | As of: ${metrics.formattedAsOfDate} | Days: ${metrics.overdueDays} | Int: Rs.${metrics.interestAmount.toFixed(2)} | Total: Rs.${metrics.totalOutstanding.toFixed(2)}`,
    );
  }

  lines.push("");
  lines.push(`Principal outstanding: Rs.${totals.principal.toFixed(2)}`);
  lines.push(`Interest outstanding: Rs.${totals.interest.toFixed(2)}`);
  lines.push(`Gross total: Rs.${totals.grossTotal.toFixed(2)}`);
  lines.push(`Settled amount received: Rs.${totals.settledAmount.toFixed(2)}`);
  lines.push(`Remaining balance: Rs.${totals.remainingBalance.toFixed(2)}`);

  return lines.join("\n");
}

export function getOutstandingTotals(
  items: OutstandingPreview[],
  interestRate: number,
  settledAmount = 0,
): OutstandingTotals {
  let principal = 0;
  let interest = 0;
  let grossTotal = 0;

  for (const item of items) {
    const metrics = getOutstandingMetrics(item, interestRate);
    principal += item.amount;
    interest += metrics.interestAmount;
    grossTotal += metrics.totalOutstanding;
  }

  const normalizedSettledAmount = Number(settledAmount.toFixed(2));
  const remainingBalance = Math.max(grossTotal - normalizedSettledAmount, 0);

  return {
    principal: Number(principal.toFixed(2)),
    interest: Number(interest.toFixed(2)),
    grossTotal: Number(grossTotal.toFixed(2)),
    settledAmount: normalizedSettledAmount,
    remainingBalance: Number(remainingBalance.toFixed(2)),
  };
}
