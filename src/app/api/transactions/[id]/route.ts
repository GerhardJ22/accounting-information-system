import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// Temporary demo user until authentication is implemented.
const DEMO_USER_ID = 1;

// PUT /api/transactions/[id]
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const transactionId = Number(id);

    // Validate transaction ID.
    if (!Number.isInteger(transactionId) || transactionId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid transaction ID." },
        { status: 400 },
      );
    }

    // Check whether the transaction exists and belongs to the demo user.
    const existingTransaction = await prisma.transaction.findFirst({
      where: {
        id: transactionId,
        userId: DEMO_USER_ID,
      },
    });

    if (!existingTransaction) {
      return NextResponse.json(
        { success: false, message: "Transaction not found." },
        { status: 404 },
      );
    }

    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400 },
      );
    }

    const data = body as Record<string, unknown>;

    const {
      accountId,
      customerId,
      supplierId,
      type,
      amount,
      paymentMethod,
      date,
      category,
      description,
    } = data;

    // Validate required fields.
    if (
      typeof accountId !== "number" ||
      !Number.isInteger(accountId) ||
      accountId <= 0 ||
      typeof type !== "string" ||
      typeof amount !== "string" ||
      typeof date !== "string" ||
      typeof category !== "string" ||
      !category.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Missing or invalid required fields." },
        { status: 400 },
      );
    }

    // Validate transaction type.
    if (!["Income", "Expense"].includes(type)) {
      return NextResponse.json(
        { success: false, message: "Type must be Income or Expense." },
        { status: 400 },
      );
    }

    // Validate amount.
    if (
      !/^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/.test(amount) ||
      Number(amount) <= 0
    ) {
      return NextResponse.json(
        { success: false, message: "Amount must be a positive number with up to 2 decimal places." },
        { status: 400 },
      );
    }

    // Validate date format and actual calendar date.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { success: false, message: "Date must use YYYY-MM-DD format." },
        { status: 400 },
      );
    }

    const transactionDate = new Date(`${date}T00:00:00.000Z`);

    if (
      Number.isNaN(transactionDate.getTime()) ||
      transactionDate.toISOString().slice(0, 10) !== date
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid transaction date." },
        { status: 400 },
      );
    }

    // Validate optional fields.
    const optionalIds = [customerId, supplierId];

    if (
      optionalIds.some(
        (value) =>
          value !== undefined &&
          value !== null &&
          (typeof value !== "number" ||
            !Number.isInteger(value) ||
            value <= 0),
      ) ||
      (paymentMethod !== undefined &&
        paymentMethod !== null &&
        typeof paymentMethod !== "string") ||
      (description !== undefined &&
        description !== null &&
        typeof description !== "string")
    ) {
      return NextResponse.json(
        { success: false, message: "One or more optional fields are invalid." },
        { status: 400 },
      );
    }

    // Validate account ownership.
    const account = await prisma.account.findFirst({
      where: {
        id: accountId,
        userId: DEMO_USER_ID,
      },
    });

    if (!account) {
      return NextResponse.json(
        { success: false, message: "Account not found." },
        { status: 404 },
      );
    }

    // Validate customer ownership if provided.
    if (customerId !== undefined && customerId !== null) {
      const customer = await prisma.customer.findFirst({
        where: {
          id: customerId as number,
          userId: DEMO_USER_ID,
        },
      });

      if (!customer) {
        return NextResponse.json(
          { success: false, message: "Customer not found." },
          { status: 404 },
        );
      }
    }

    // Validate supplier ownership if provided.
    if (supplierId !== undefined && supplierId !== null) {
      const supplier = await prisma.supplier.findFirst({
        where: {
          id: supplierId as number,
          userId: DEMO_USER_ID,
        },
      });

      if (!supplier) {
        return NextResponse.json(
          { success: false, message: "Supplier not found." },
          { status: 404 },
        );
      }
    }

    // Update the transaction.
    const updatedTransaction = await prisma.transaction.update({
      where: {
        id: transactionId,
      },
      data: {
        accountId,
        customerId: customerId as number | null,
        supplierId: supplierId as number | null,
        type,
        amount,
        paymentMethod:
          typeof paymentMethod === "string"
            ? paymentMethod.trim() || null
            : null,
        transactionDate,
        category: category.trim(),
        description:
          typeof description === "string"
            ? description.trim() || null
            : null,
      },
      include: {
        account: {
          select: {
            accountName: true,
          },
        },
        customer: {
          select: {
            name: true,
          },
        },
        supplier: {
          select: {
            companyName: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: updatedTransaction.id,
        accountId: updatedTransaction.accountId,
        customerId: updatedTransaction.customerId,
        supplierId: updatedTransaction.supplierId,
        invoiceId: updatedTransaction.invoiceId,
        type: updatedTransaction.type,
        amount: updatedTransaction.amount.toString(),
        paymentMethod: updatedTransaction.paymentMethod,
        date: updatedTransaction.transactionDate,
        category: updatedTransaction.category,
        description: updatedTransaction.description,
        account: updatedTransaction.account.accountName,
        customer: updatedTransaction.customer?.name ?? null,
        supplier: updatedTransaction.supplier?.companyName ?? null,
      },
    });
  } catch (error) {
    console.error("Failed to update transaction:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update transaction.",
      },
      { status: 500 },
    );
  }
}

// DELETE /api/transactions/[id]
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const transactionId = Number(id);

    // Validate transaction ID.
    if (!Number.isInteger(transactionId) || transactionId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid transaction ID." },
        { status: 400 },
      );
    }

    // Find the transaction belonging to the demo user.
    const existingTransaction = await prisma.transaction.findFirst({
      where: {
        id: transactionId,
        userId: DEMO_USER_ID,
      },
    });

    if (!existingTransaction) {
      return NextResponse.json(
        { success: false, message: "Transaction not found." },
        { status: 404 },
      );
    }

    // Protect transactions generated from paid invoices.
    if (existingTransaction.invoiceId !== null) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This transaction is linked to an invoice and cannot be deleted directly.",
        },
        { status: 409 },
      );
    }

    // Delete only if the transaction belongs to the demo user.
    const deletedTransaction = await prisma.transaction.deleteMany({
      where: {
        id: transactionId,
        userId: DEMO_USER_ID,
      },
    });

    if (deletedTransaction.count === 0) {
      return NextResponse.json(
        { success: false, message: "Transaction not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Transaction deleted successfully.",
    });
  } catch (error) {
    console.error("Failed to delete transaction:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete transaction.",
      },
      { status: 500 },
    );
  }
}