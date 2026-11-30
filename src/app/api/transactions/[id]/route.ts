import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// PUT /api/transactions/[id]
export async function PUT(
  request: Request,
  { params }: RouteContext,
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Not authenticated." },
        { status: 401 },
      );
    }

    const { id } = await params;
    const transactionId = Number(id);

    if (!Number.isInteger(transactionId) || transactionId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid transaction ID." },
        { status: 400 },
      );
    }

    // Check transaction ownership.
    const existingTransaction = await prisma.transaction.findFirst({
      where: {
        id: transactionId,
        userId: user.id,
      },
    });

    if (!existingTransaction) {
      return NextResponse.json(
        { success: false, message: "Transaction not found." },
        { status: 404 },
      );
    }

    // Prevent direct editing of invoice-linked transactions.
    if (existingTransaction.invoiceId !== null) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Invoice-linked transactions cannot be edited directly. Please manage the payment through the invoice.",
        },
        { status: 409 },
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
        {
          success: false,
          message: "Amount must be a positive number with up to 2 decimal places.",
        },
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
        userId: user.id,
      },
    });

    if (!account) {
      return NextResponse.json(
        { success: false, message: "Account not found." },
        { status: 404 },
      );
    }
    const expectedAccountType = type.toUpperCase();

    if (account.accountType !== expectedAccountType) {
      return NextResponse.json(
        {
          success: false,
          message: `${type} transactions must use an ${expectedAccountType} account.`,
        },
        { status: 400 },
      );
    }

    // Validate customer ownership if provided.
    if (customerId !== undefined && customerId !== null) {
      const customer = await prisma.customer.findFirst({
        where: {
          id: customerId,
          userId: user.id,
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
          id: supplierId,
          userId: user.id,
        },
      });

      if (!supplier) {
        return NextResponse.json(
          { success: false, message: "Supplier not found." },
          { status: 404 },
        );
      }
    }

    // Update only the authenticated user's transaction.
    const updateResult = await prisma.transaction.updateMany({
      where: {
        id: transactionId,
        userId: user.id,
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
    });

    if (updateResult.count === 0) {
      return NextResponse.json(
        { success: false, message: "Transaction not found." },
        { status: 404 },
      );
    }

    const updatedTransaction = await prisma.transaction.findFirst({
      where: {
        id: transactionId,
        userId: user.id,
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

    if (!updatedTransaction) {
      return NextResponse.json(
        { success: false, message: "Transaction not found." },
        { status: 404 },
      );
    }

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
  { params }: RouteContext,
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Not authenticated." },
        { status: 401 },
      );
    }

    const { id } = await params;
    const transactionId = Number(id);

    // Validate transaction ID.
    if (!Number.isInteger(transactionId) || transactionId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid transaction ID." },
        { status: 400 },
      );
    }

    // Find the transaction belonging to the authenticated user.
    const existingTransaction = await prisma.transaction.findFirst({
      where: {
        id: transactionId,
        userId: user.id,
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

    // Delete only the authenticated user's transaction.
    const deletedTransaction = await prisma.transaction.deleteMany({
      where: {
        id: transactionId,
        userId: user.id,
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