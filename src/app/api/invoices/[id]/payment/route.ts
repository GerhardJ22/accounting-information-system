import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

// POST /api/invoices/[id]/payment
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    // 1. Authenticate user.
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

    const { id } = await params;
    const invoiceId = Number(id);

    // 2. Validate invoice ID.
    if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid invoice ID.",
        },
        { status: 400 },
      );
    }

    // 3. Parse payment details.
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid JSON request body.",
        },
        { status: 400 },
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid payment details.",
        },
        { status: 400 },
      );
    }

    const { accountId, paymentMethod, transactionDate } =
      body as Record<string, unknown>;

    // 4. Validate account ID.
    if (
      typeof accountId !== "number" ||
      !Number.isInteger(accountId) ||
      accountId <= 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "A valid account ID is required.",
        },
        { status: 400 },
      );
    }

    // 5. Validate payment method.
    if (
      typeof paymentMethod !== "string" ||
      paymentMethod.trim() === "" ||
      paymentMethod.trim().length > 30
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "A valid payment method is required (maximum 30 characters).",
        },
        { status: 400 },
      );
    }

    // 6. Validate transaction date.
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

    const isValidDate =
      typeof transactionDate === "string" &&
      dateRegex.test(transactionDate) &&
      !Number.isNaN(
        new Date(`${transactionDate}T00:00:00.000Z`).getTime(),
      ) &&
      new Date(`${transactionDate}T00:00:00.000Z`)
        .toISOString()
        .slice(0, 10) === transactionDate;

    if (!isValidDate) {
      return NextResponse.json(
        {
          success: false,
          message: "A valid transaction date is required (YYYY-MM-DD).",
        },
        { status: 400 },
      );
    }

    // 7. Process payment atomically.
    const result = await prisma.$transaction(async (tx) => {
      // Find invoice belonging to the authenticated user.
      const invoice = await tx.invoice.findFirst({
        where: {
          id: invoiceId,
          userId: user.id,
        },
        include: {
          transaction: {
            select: {
              id: true,
            },
          },
        },
      });

      if (!invoice) {
        return { kind: "not-found" as const };
      }

      // Prevent duplicate payments.
      if (invoice.status === "Paid" || invoice.transaction) {
        return { kind: "already-paid" as const };
      }

      // Verify account ownership.
      const account = await tx.account.findFirst({
        where: {
          id: accountId,
          userId: user.id,
        },
      });

      if (!account) {
        return { kind: "account-not-found" as const };
      }

      // Create the corresponding income transaction.
      const incomeTransaction = await tx.transaction.create({
        data: {
          userId: user.id,
          accountId,
          customerId: invoice.customerId,
          invoiceId: invoice.id,
          type: "Income",
          amount: invoice.totalAmount,
          paymentMethod: paymentMethod.trim(),
          transactionDate: new Date(
            `${transactionDate}T00:00:00.000Z`,
          ),
          category: "Invoice Payment",
          description: `Payment received for invoice ${invoice.invoiceNumber}`,
        },
      });

      // Mark invoice as paid.
      const updatedInvoice = await tx.invoice.update({
        where: {
          id: invoice.id,
        },
        data: {
          status: "Paid",
        },
      });

      return {
        kind: "success" as const,
        invoice: updatedInvoice,
        transaction: incomeTransaction,
      };
    });

    // 8. Handle database operation results.
    if (result.kind === "not-found") {
      return NextResponse.json(
        {
          success: false,
          message: "Invoice not found.",
        },
        { status: 404 },
      );
    }

    if (result.kind === "already-paid") {
      return NextResponse.json(
        {
          success: false,
          message: "This invoice has already been paid.",
        },
        { status: 409 },
      );
    }

    if (result.kind === "account-not-found") {
      return NextResponse.json(
        {
          success: false,
          message: "Account not found.",
        },
        { status: 404 },
      );
    }

    // 9. Return successful payment response.
    return NextResponse.json(
      {
        success: true,
        message: "Invoice payment recorded successfully.",
        data: {
          invoice: {
            id: result.invoice.id,
            invoiceNumber: result.invoice.invoiceNumber,
            status: result.invoice.status,
            totalAmount: result.invoice.totalAmount.toString(),
          },
          transaction: {
            id: result.transaction.id,
            type: result.transaction.type,
            amount: result.transaction.amount.toString(),
            accountId: result.transaction.accountId,
            paymentMethod: result.transaction.paymentMethod,
            transactionDate:
              result.transaction.transactionDate.toISOString().slice(0, 10),
            category: result.transaction.category,
            invoiceId: result.transaction.invoiceId,
          },
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to process invoice payment:", error);

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "This invoice has already been paid.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Failed to process invoice payment.",
      },
      { status: 500 },
    );
  }
}