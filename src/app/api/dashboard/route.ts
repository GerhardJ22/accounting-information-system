import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

type DashboardPeriod =
  | "this-month"
  | "last-month"
  | "this-quarter"
  | "this-year";

function getPeriodRange(
  period: DashboardPeriod,
  today: Date,
) {
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth();

  let start: Date;
  let end: Date;

  switch (period) {
    case "last-month":
      start = new Date(Date.UTC(year, month - 1, 1));
      end = new Date(Date.UTC(year, month, 1));
      break;

    case "this-quarter": {
      const quarterStartMonth = Math.floor(month / 3) * 3;
      start = new Date(Date.UTC(year, quarterStartMonth, 1));
      end = new Date(Date.UTC(year, quarterStartMonth + 3, 1));
      break;
    }

    case "this-year":
      start = new Date(Date.UTC(year, 0, 1));
      end = new Date(Date.UTC(year + 1, 0, 1));
      break;

    default:
      start = new Date(Date.UTC(year, month, 1));
      end = new Date(Date.UTC(year, month + 1, 1));
  }

  const duration = end.getTime() - start.getTime();

  return {
    start,
    end,
    previousStart: new Date(start.getTime() - duration),
    previousEnd: start,
  };
}

// Convert a decimal amount into integer cents.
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

// GET /api/dashboard
export async function GET(request: Request) {
  try {
    // 1. Authenticate the current user.
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized. Please log in.",
        },
        { status: 401 },
      );
    }

    // 2. Determine today's date.
    // Invoice due dates are stored as date-only values.
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const { searchParams } = new URL(request.url);

    const requestedPeriod = searchParams.get("period");

    const validPeriods: DashboardPeriod[] = [
      "this-month",
      "last-month",
      "this-quarter",
      "this-year",
    ];

    const period: DashboardPeriod =
      validPeriods.includes(requestedPeriod as DashboardPeriod)
        ? (requestedPeriod as DashboardPeriod)
        : "this-month";

    const { start, end, previousStart, previousEnd } =
      getPeriodRange(period, today);

    // Six-month reporting period, including the current month.
    const currentMonth = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1),
    );

    const startMonth = new Date(
      Date.UTC(
        currentMonth.getUTCFullYear(),
        currentMonth.getUTCMonth() - 5,
        1,
      ),
    );

    const nextMonth = new Date(
      Date.UTC(
        currentMonth.getUTCFullYear(),
        currentMonth.getUTCMonth() + 1,
        1,
      ),
    );

    // 3. Retrieve dashboard data for this user.
    const [
      incomeResult,
      expenseResult,
      previousIncomeResult,
      previousExpenseResult,
      outstandingResult,
      paidInvoiceCount,
      pendingInvoiceCount,
      overdueInvoiceCount,
      activeCustomerCount,
      profile,
      monthlyCashFlowResult,
    ] = await Promise.all([
      // Total income.
      prisma.transaction.aggregate({
        where: {
          userId: user.id,
          type: "Income",
          transactionDate: {
            gte: start,
            lt: end,
          },
        },
        _sum: {
          amount: true,
        },
      }),

      // Total expenses.
      prisma.transaction.aggregate({
        where: {
          userId: user.id,
          type: "Expense",
          transactionDate: {
            gte: start,
            lt: end,
          },
        },
        _sum: {
          amount: true,
        },
      }),

      // Previous-period income.
      prisma.transaction.aggregate({
        where: {
          userId: user.id,
          type: "Income",
          transactionDate: {
            gte: previousStart,
            lt: previousEnd,
          },
        },
        _sum: {
          amount: true,
        },
      }),

      // Previous-period expenses.
      prisma.transaction.aggregate({
        where: {
          userId: user.id,
          type: "Expense",
          transactionDate: {
            gte: previousStart,
            lt: previousEnd,
          },
        },
        _sum: {
          amount: true,
        },
      }),

      // Total value of unpaid invoices.
      prisma.invoice.aggregate({
        where: {
          userId: user.id,
          status: {
            not: "Paid",
          },
        },
        _sum: {
          totalAmount: true,
        },
      }),

      // Number of paid invoices.
      prisma.invoice.count({
        where: {
          userId: user.id,
          status: "Paid",
        },
      }),

      // Unpaid invoices that are not overdue.
      prisma.invoice.count({
        where: {
          userId: user.id,
          status: {
            not: "Paid",
          },
          dueDate: {
            gte: today,
          },
        },
      }),

      // Unpaid invoices past their due date.
      prisma.invoice.count({
        where: {
          userId: user.id,
          status: {
            not: "Paid",
          },
          dueDate: {
            lt: today,
          },
        },
      }),

      // Number of active customers.
      prisma.customer.count({
        where: {
          userId: user.id,
          status: "ACTIVE",
        },
      }),

      // Retrieve the user's preferred currency.
      prisma.userProfile.findUnique({
        where: {
          userId: user.id,
        },
        select: {
          currency: true,
        },
      }),

      // Monthly income and expense aggregation.
      prisma.$queryRaw<
        Array<{
          month: string;
          income: string;
          expenses: string;
        }>
      >`
        SELECT
          TO_CHAR(
            DATE_TRUNC('month', "transaction_date"),
            'YYYY-MM'
          ) AS "month",

          COALESCE(
            SUM("amount") FILTER (WHERE "type" = 'Income'),
            0
          )::text AS "income",

          COALESCE(
            SUM("amount") FILTER (WHERE "type" = 'Expense'),
            0
          )::text AS "expenses"

        FROM "TRANSACTIONS"

        WHERE "user_id" = ${user.id}
          AND "transaction_date" >= ${startMonth}
          AND "transaction_date" < ${nextMonth}

        GROUP BY DATE_TRUNC('month', "transaction_date")
        ORDER BY DATE_TRUNC('month', "transaction_date")
      `,
    ]);

    // 4. Convert financial totals into strings.
    const totalIncome =
      incomeResult._sum.amount?.toString() ?? "0.00";

    const totalExpenses =
      expenseResult._sum.amount?.toString() ?? "0.00";

    const outstandingInvoices =
      outstandingResult._sum.totalAmount?.toString() ?? "0.00";

    // 5. Calculate net income using integer-cent arithmetic.
    const netIncome =
      toCents(totalIncome) - toCents(totalExpenses);
    
    const previousIncome =
      previousIncomeResult._sum.amount?.toString() ?? "0.00";

    const previousExpenses =
      previousExpenseResult._sum.amount?.toString() ?? "0.00";

    const previousNetIncome =
      toCents(previousIncome) - toCents(previousExpenses);

    // Map database results by month.
    const monthlyResults = new Map(
      monthlyCashFlowResult.map((item) => [item.month, item]),
    );

    // Generate all six months, including months without transactions.
    const cashFlow = Array.from({ length: 6 }, (_, index) => {
      const monthDate = new Date(
        Date.UTC(
          startMonth.getUTCFullYear(),
          startMonth.getUTCMonth() + index,
          1,
        ),
      );

      const month = monthDate.toISOString().slice(0, 7);
      const result = monthlyResults.get(month);

      const income = result?.income ?? "0.00";
      const expenses = result?.expenses ?? "0.00";

      const netCashFlow =
        toCents(income) - toCents(expenses);

      return {
        month,
        income,
        expenses,
        netCashFlow: fromCents(netCashFlow),
      };
    });

    // 6. Return the dashboard summary.
    return NextResponse.json({
      success: true,
      data: {
        currency: profile?.currency ?? "USD",
        summary: {
          totalIncome,
          totalExpenses,
          netIncome: fromCents(netIncome),
          outstandingInvoices,
          paidInvoiceCount,
          pendingInvoiceCount,
          overdueInvoiceCount,
          activeCustomerCount,
        },
        comparison: {
          previousIncome,
          previousExpenses,
          previousNetIncome: fromCents(previousNetIncome),
        },
        cashFlow,
      },
    });
  } catch (error) {
    console.error("Failed to fetch dashboard data:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch dashboard data.",
      },
      { status: 500 },
    );
  }
}
