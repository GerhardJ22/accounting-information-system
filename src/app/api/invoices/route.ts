
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// Temporary demo user until authentication is implemented.
const DEMO_USER_ID = 1;

// GET /api/invoices
export async function GET() {
  try {
    const invoices = await prisma.invoice.findMany({
      where: {
        userId: DEMO_USER_ID,
      },
      orderBy: {
        issueDate: "desc",
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        items: true,
      },
    });

    const formattedInvoices = invoices.map((invoice) => ({
      id: invoice.id,
      userId: invoice.userId,
      customerId: invoice.customerId,
      invoiceNumber: invoice.invoiceNumber,
      totalAmount: invoice.totalAmount.toString(),
      status: invoice.status,
      issueDate: invoice.issueDate.toISOString().slice(0, 10),
      dueDate: invoice.dueDate.toISOString().slice(0, 10),

      customer: invoice.customer,

      items: invoice.items.map((item) => ({
        id: item.id,
        invoiceId: item.invoiceId,
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice.toString(),
        subtotal: item.subtotal.toString(),
      })),
    }));

    return NextResponse.json({
      success: true,
      data: formattedInvoices,
    });
  } catch (error) {
    console.error("Failed to retrieve invoices:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to retrieve invoices.",
      },
      { status: 500 },
    );
  }
}

// POST /api/invoices
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      customerId,
      invoiceNumber,
      issueDate,
      dueDate,
      items,
    } = body;

    // Validate customer ID.
    if (
      !Number.isInteger(customerId) ||
      customerId <= 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "A valid customer ID is required.",
        },
        { status: 400 },
      );
    }

    // Validate invoice number.
    if (
      typeof invoiceNumber !== "string" ||
      invoiceNumber.trim() === ""
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invoice number is required.",
        },
        { status: 400 },
      );
    }

    // Validate dates.
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

    const isValidDate = (value: unknown) => {
      if (typeof value !== "string" || !dateRegex.test(value)) {
        return false;
      }

      const date = new Date(`${value}T00:00:00.000Z`);

      return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
      );
    };

    if (!isValidDate(issueDate) || !isValidDate(dueDate)) {
      return NextResponse.json(
        {
          success: false,
          message: "Valid issue date and due date are required (YYYY-MM-DD).",
        },
        { status: 400 },
      );
    }

    if (dueDate < issueDate) {
      return NextResponse.json(
        {
          success: false,
          message: "Due date cannot be earlier than issue date.",
        },
        { status: 400 },
      );
    }

    // Validate invoice items.
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "At least one invoice item is required.",
        },
        { status: 400 },
      );
    }

    for (const item of items) {
      if (
        typeof item.description !== "string" ||
        item.description.trim() === ""
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Every invoice item must have a description.",
          },
          { status: 400 },
        );
      }

      if (
        !Number.isInteger(item.quantity) ||
        item.quantity <= 0
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Item quantity must be a positive integer.",
          },
          { status: 400 },
        );
      }

      if (
        typeof item.unitPrice !== "string" ||
        !/^\d+(\.\d{1,2})?$/.test(item.unitPrice) ||
        !Number.isFinite(Number(item.unitPrice))
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Unit price must be a valid non-negative amount with up to two decimal places.",
          },
          { status: 400 },
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: "Invoice validation passed.",
    });
  } catch (error) {
    console.error("Failed to validate invoice:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Invalid invoice request.",
      },
      { status: 400 },
    );
  }
}