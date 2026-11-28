
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// Temporary demo user until authentication is implemented.
const DEMO_USER_ID = 1;

// Validate YYYY-MM-DD and ensure it represents a real calendar date.
function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

// Convert a decimal amount into integer cents.
// This avoids floating-point arithmetic errors.
function toCents(amount: string): bigint {
  const [whole, fraction = ""] = amount.split(".");
  const cents = fraction.padEnd(2, "0").slice(0, 2);

  return BigInt(whole) * BigInt(100) + BigInt(cents);
}

// Convert integer cents back into a decimal string.
function fromCents(amount: bigint): string {
  const sign = amount < BigInt(0) ? "-" : "";
  const absolute = amount < BigInt(0) ? -amount : amount;

  const whole = absolute / BigInt(100);
  const fraction = (absolute % BigInt(100))
    .toString()
    .padStart(2, "0");

  return `${sign}${whole}.${fraction}`;
}

// GET /api/reports?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // Validate required date parameters.
    if (!startDate || !endDate) {
      return NextResponse.json(
        {
          success: false,
          message: "Start date and end date are required.",
        },
        { status: 400 },
      );
    }

    if (!isValidDate(startDate) || !isValidDate(endDate)) {
      return NextResponse.json(
        {
          success: false,
          message: "Dates must be valid and use YYYY-MM-DD format.",
        },
        { status: 400 },
      );
    }

    if (startDate > endDate) {
      return NextResponse.json(
        {
          success: false,
          message: "Start date cannot be later than end date.",
        },
        { status: 400 },
      );
    }

    const dateFilter = {
      userId: DEMO_USER_ID,
      transactionDate: {
        gte: new Date(`${startDate}T00:00:00.000Z`),
        lte: new Date(`${endDate}T00:00:00.000Z`),
      },
    };

    // Retrieve income, expenses, and category breakdowns.
    const [incomeResult, expenseResult, transactionCount, categoryResults] =
      await Promise.all([
        prisma.transaction.aggregate({
          where: {
            ...dateFilter,
            type: "Income",
          },
          _sum: {
            amount: true,
          },
        }),

        prisma.transaction.aggregate({
          where: {
            ...dateFilter,
            type: "Expense",
          },
          _sum: {
            amount: true,
          },
        }),

        prisma.transaction.count({
          where: dateFilter,
        }),

        prisma.transaction.groupBy({
          by: ["type", "category"],
          where: dateFilter,
          _sum: {
            amount: true,
          },
          orderBy: {
            category: "asc",
          },
        }),
      ]);

    const totalIncome =
      incomeResult._sum.amount?.toString() ?? "0.00";

    const totalExpenses =
      expenseResult._sum.amount?.toString() ?? "0.00";

    // Calculate net profit using exact integer-cent arithmetic.
    const netProfit =
      toCents(totalIncome) - toCents(totalExpenses);

    const incomeByCategory = categoryResults
      .filter((item) => item.type === "Income")
      .map((item) => ({
        category: item.category,
        amount: item._sum.amount?.toString() ?? "0.00",
      }));

    const expensesByCategory = categoryResults
      .filter((item) => item.type === "Expense")
      .map((item) => ({
        category: item.category,
        amount: item._sum.amount?.toString() ?? "0.00",
      }));

    return NextResponse.json({
      success: true,
      data: {
        period: {
          startDate,
          endDate,
        },
        summary: {
          totalIncome,
          totalExpenses,
          netProfit: fromCents(netProfit),
          transactionCount,
        },
        incomeByCategory,
        expensesByCategory,
      },
    });
  } catch (error) {
    console.error("Failed to generate financial report:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to generate financial report.",
      },
      { status: 500 },
    );
  }
}
