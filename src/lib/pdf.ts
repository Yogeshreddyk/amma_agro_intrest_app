import { format } from "date-fns";
import { PDFDocument, StandardFonts, rgb, type PDFPage, type PDFFont } from "pdf-lib";

import {
  getOutstandingMetrics,
  getOutstandingTotals,
  type OutstandingPreview,
} from "@/lib/outstanding";

const COMPANY_NAME = "Amma Agro Agencies";

export async function buildOutstandingPdf(args: {
  customerName: string;
  village?: string | null;
  interestRate: number;
  items: OutstandingPreview[];
  settledAmount?: number;
}) {
  const pdf = await PDFDocument.create();
  const regularFont = await pdf.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold);
  const generatedAt = new Date();
  const totals = getOutstandingTotals(args.items, args.interestRate, args.settledAmount ?? 0);
  const pageSize: [number, number] = [595.28, 841.89];
  const marginLeft = 40;
  const marginRight = 40;
  const topMargin = 48;
  const bottomMargin = 48;
  const tableWidth = pageSize[0] - marginLeft - marginRight;
  const columns = [
    { key: "billNumber", label: "Bill No", width: 80 },
    { key: "billDate", label: "Date", width: 72 },
    { key: "amount", label: "Amount", width: 86 },
    { key: "days", label: "Days", width: 50 },
    { key: "interest", label: "Interest", width: 94 },
    { key: "total", label: "Total", width: 95 },
  ] as const;

  let page: PDFPage = pdf.addPage(pageSize);
  let cursorY = page.getHeight() - topMargin;

  const addPage = () => {
    page = pdf.addPage(pageSize);
    cursorY = page.getHeight() - topMargin;
  };

  const drawText = (text: string, x: number, y: number, font: PDFFont, size: number, color = rgb(0.12, 0.12, 0.12)) => {
    page.drawText(text, {
      x,
      y,
      size,
      font,
      color,
    });
  };

  const drawWrappedTextBlock = (
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    font: PDFFont,
    size: number,
    color = rgb(0.12, 0.12, 0.12),
  ) => {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let currentLine = "";

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
        }
        currentLine = word;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    lines.forEach((line, index) => {
      drawText(line, x, y - index * (size + 3), font, size, color);
    });

    return lines.length;
  };

  const drawHeader = () => {
    drawText(COMPANY_NAME, marginLeft, cursorY, boldFont, 22, rgb(0.05, 0.24, 0.45));
    cursorY -= 28;
    drawText("Outstanding Statement", marginLeft, cursorY, boldFont, 14, rgb(0.2, 0.2, 0.2));
    drawText(`Statement Date: ${format(generatedAt, "dd-MM-yyyy")}`, 360, cursorY, regularFont, 10, rgb(0.35, 0.35, 0.35));
    cursorY -= 24;

    page.drawRectangle({
      x: marginLeft,
      y: cursorY - 38,
      width: tableWidth,
      height: 48,
      color: rgb(0.96, 0.97, 0.99),
      borderColor: rgb(0.83, 0.86, 0.9),
      borderWidth: 1,
    });

    drawText(`Customer: ${args.customerName}`, marginLeft + 12, cursorY - 14, boldFont, 11);
    const villageLine = args.village ? `Village: ${args.village}` : "Village: -";
    drawText(villageLine, marginLeft + 12, cursorY - 30, regularFont, 10);
    drawText(`Interest Rate: ${args.interestRate}% p.a.`, 360, cursorY - 14, regularFont, 10);
    drawText(`Bills: ${args.items.length}`, 360, cursorY - 30, regularFont, 10);
    cursorY -= 56;
  };

  const drawTableHeader = () => {
    const rowHeight = 24;
    let currentX = marginLeft;

    page.drawRectangle({
      x: marginLeft,
      y: cursorY - rowHeight + 6,
      width: tableWidth,
      height: rowHeight,
      color: rgb(0.1, 0.26, 0.46),
    });

    for (const column of columns) {
      drawText(column.label, currentX + 6, cursorY - 11, boldFont, 9, rgb(1, 1, 1));
      currentX += column.width;
    }

    cursorY -= rowHeight;
  };

  const drawTableRow = (values: string[], shaded: boolean) => {
    const rowHeight = 30;
    let currentX = marginLeft;

    page.drawRectangle({
      x: marginLeft,
      y: cursorY - rowHeight + 6,
      width: tableWidth,
      height: rowHeight,
      color: shaded ? rgb(0.985, 0.988, 0.995) : rgb(1, 1, 1),
      borderColor: rgb(0.87, 0.89, 0.93),
      borderWidth: 0.6,
    });

    values.forEach((value, index) => {
      const column = columns[index];
      drawWrappedTextBlock(value, currentX + 6, cursorY - 11, column.width - 12, regularFont, 9);
      currentX += column.width;
      if (index < columns.length - 1) {
        page.drawLine({
          start: { x: currentX, y: cursorY - rowHeight + 6 },
          end: { x: currentX, y: cursorY + 6 },
          thickness: 0.4,
          color: rgb(0.87, 0.89, 0.93),
        });
      }
    });

    cursorY -= rowHeight;
  };

  const drawSummary = () => {
    const boxY = cursorY - 80;
    page.drawRectangle({
      x: marginLeft,
      y: boxY,
      width: tableWidth,
      height: 88,
      color: rgb(0.96, 0.97, 0.99),
      borderColor: rgb(0.83, 0.86, 0.9),
      borderWidth: 1,
    });

    drawText("Summary", marginLeft + 12, cursorY - 12, boldFont, 12, rgb(0.05, 0.24, 0.45));
    drawText(`Principal Outstanding: Rs.${totals.principal.toFixed(2)}`, marginLeft + 12, cursorY - 30, regularFont, 10);
    drawText(`Interest Outstanding: Rs.${totals.interest.toFixed(2)}`, marginLeft + 12, cursorY - 46, regularFont, 10);
    drawText(`Settled Amount: Rs.${totals.settledAmount.toFixed(2)}`, marginLeft + 12, cursorY - 62, regularFont, 10);
    drawText(`Gross Total: Rs.${totals.grossTotal.toFixed(2)}`, 330, cursorY - 30, regularFont, 10, rgb(0.05, 0.24, 0.45));
    drawText(`Remaining Balance: Rs.${totals.remainingBalance.toFixed(2)}`, 330, cursorY - 50, boldFont, 12, rgb(0.05, 0.24, 0.45));
    cursorY -= 100;
  };

  drawHeader();
  drawTableHeader();

  args.items.forEach((item, index) => {
    if (cursorY - 40 < bottomMargin) {
      addPage();
      drawHeader();
      drawTableHeader();
    }

    const metrics = getOutstandingMetrics(item, args.interestRate, generatedAt);
    drawTableRow(
      [
        item.billNumber,
        format(item.statementDate, "dd-MM-yyyy"),
        `Rs.${item.amount.toFixed(2)}`,
        String(metrics.overdueDays),
        `Rs.${metrics.interestAmount.toFixed(2)}`,
        `Rs.${metrics.totalOutstanding.toFixed(2)}`,
      ],
      index % 2 === 0,
    );
  });

  if (cursorY - 90 < bottomMargin) {
    addPage();
    drawHeader();
  }
  drawSummary();

  return Buffer.from(await pdf.save());
}
