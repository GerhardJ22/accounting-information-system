import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

// GET /api/transactions
export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Not authenticated." },
        { status: 401 },
      );
    }

    const profile = await prisma.userProfile.findUnique({
      where: { userId: user.id },
      select: { currency: true },
    });

    const transactions = await prisma.transaction.findMany({
      where: {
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
      orderBy: {
        transactionDate: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      currency: profile?.currency ?? "USD",
      data: transactions.map((transaction) => ({
        id: transaction.id,
        accountId: transaction.accountId,
        customerId: transaction.customerId,
        supplierId: transaction.supplierId,
        invoiceId: transaction.invoiceId,
        type: transaction.type,
        amount: transaction.amount.toString(),
        paymentMethod: transaction.paymentMethod,
        date: transaction.transactionDate,
        category: transaction.category,
        description: transaction.description,
        account: transaction.account.accountName,
        customer: transaction.customer?.name ?? null,
        supplier: transaction.supplier?.companyName ?? null,
      })),
    });
  } catch (error) {
    console.error("Failed to fetch transactions:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch transactions.",
      },
      { status: 500 },
    );
  }
}

// POST /api/transactions
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Not authenticated." },
        { status: 401 },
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

    // Validate amount: positive decimal, maximum 2 decimal places.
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
        (id) =>
          id !== undefined &&
          id !== null &&
          (typeof id !== "number" || !Number.isInteger(id) || id <= 0),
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

    // Check that the account belongs to the authenticated user.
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

    // Check customer ownership if customerId was provided.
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

    // Check supplier ownership if supplierId was provided.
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

    // Create the transaction.
    const transaction = await prisma.transaction.create({
      data: {
        userId: user.id,
        accountId,
        customerId: customerId as number | null | undefined,
        supplierId: supplierId as number | null | undefined,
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

    return NextResponse.json(
      {
        success: true,
        data: {
          id: transaction.id,
          accountId: transaction.accountId,
          customerId: transaction.customerId,
          supplierId: transaction.supplierId,
          invoiceId: transaction.invoiceId,
          type: transaction.type,
          amount: transaction.amount.toString(),
          paymentMethod: transaction.paymentMethod,
          date: transaction.transactionDate,
          category: transaction.category,
          description: transaction.description,
          account: transaction.account.accountName,
          customer: transaction.customer?.name ?? null,
          supplier: transaction.supplier?.companyName ?? null,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to create transaction:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to create transaction.",
      },
      { status: 500 },
    );
  }
}