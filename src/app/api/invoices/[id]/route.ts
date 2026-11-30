import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

// GET /api/invoices/[id]
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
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

    // Validate invoice ID.
    if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid invoice ID.",
        },
        { status: 400 },
      );
    }

    // Retrieve invoice with its customer and items.
    const invoice = await prisma.invoice.findFirst({
      where: {
        id: invoiceId,
        userId: user.id,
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

    // Handle invoice not found.
    if (!invoice) {
      return NextResponse.json(
        {
          success: false,
          message: "Invoice not found.",
        },
        { status: 404 },
      );
    }

    // Format the response.
    const formattedInvoice = {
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
    };

    return NextResponse.json({
      success: true,
      data: formattedInvoice,
    });
  } catch (error) {
    console.error("Failed to retrieve invoice:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to retrieve invoice.",
      },
      { status: 500 },
    );
  }
}


// PUT /api/invoices/[id]
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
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

    // Validate invoice ID.
    if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid invoice ID.",
        },
        { status: 400 },
      );
    }

    const body = await request.json();

    const {
      customerId,
      invoiceNumber,
      issueDate,
      dueDate,
      items,
    } = body;

    // Validate customer ID.
    if (!Number.isInteger(customerId) || customerId <= 0) {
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

    const trimmedInvoiceNumber = invoiceNumber.trim();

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
        !item ||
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

    // Calculate item subtotals and invoice total.
    let totalAmount = new Prisma.Decimal(0);

    const invoiceItems = items.map((item) => {
      const unitPrice = new Prisma.Decimal(item.unitPrice);
      const subtotal = unitPrice.mul(item.quantity);

      totalAmount = totalAmount.add(subtotal);

      return {
        description: item.description.trim(),
        quantity: item.quantity,
        unitPrice,
        subtotal,
      };
    });

    // Perform all database changes atomically.
    const result = await prisma.$transaction(async (tx) => {
      // Find invoice belonging to the current user.
      const existingInvoice = await tx.invoice.findFirst({
        where: {
          id: invoiceId,
          userId: user.id,
        },
      });

      if (!existingInvoice) {
        return { kind: "not-found" as const };
      }

      // Paid invoices cannot be edited.
      if (existingInvoice.status === "Paid") {
        return { kind: "paid" as const };
      }

      // Verify customer ownership.
      const customer = await tx.customer.findFirst({
        where: {
          id: customerId,
          userId: user.id,
        },
      });

      if (!customer) {
        return { kind: "customer-not-found" as const };
      }

      // Prevent duplicate invoice numbers.
      const duplicateInvoice = await tx.invoice.findFirst({
        where: {
          userId: user.id,
          invoiceNumber: trimmedInvoiceNumber,
          NOT: {
            id: invoiceId,
          },
        },
      });

      if (duplicateInvoice) {
        return { kind: "duplicate" as const };
      }

      // Delete old items before replacing them.
      await tx.invoiceItem.deleteMany({
        where: {
          invoiceId,
        },
      });

      // Update invoice and create its replacement items.
      const updatedInvoice = await tx.invoice.update({
        where: {
          id: invoiceId,
        },
        data: {
          customerId,
          invoiceNumber: trimmedInvoiceNumber,
          issueDate: new Date(`${issueDate}T00:00:00.000Z`),
          dueDate: new Date(`${dueDate}T00:00:00.000Z`),
          totalAmount,

          items: {
            create: invoiceItems,
          },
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

      return {
        kind: "updated" as const,
        invoice: updatedInvoice,
      };
    });

    // Handle database operation results.
    if (result.kind === "not-found") {
      return NextResponse.json(
        {
          success: false,
          message: "Invoice not found.",
        },
        { status: 404 },
      );
    }

    if (result.kind === "paid") {
      return NextResponse.json(
        {
          success: false,
          message: "Paid invoices cannot be edited.",
        },
        { status: 409 },
      );
    }

    if (result.kind === "customer-not-found") {
      return NextResponse.json(
        {
          success: false,
          message: "Customer not found.",
        },
        { status: 404 },
      );
    }

    if (result.kind === "duplicate") {
      return NextResponse.json(
        {
          success: false,
          message: "Invoice number already exists.",
        },
        { status: 409 },
      );
    }

    const invoice = result.invoice;

    // Format response.
    const formattedInvoice = {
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
    };

    return NextResponse.json({
      success: true,
      data: formattedInvoice,
    });
  } catch (error) {
    console.error("Failed to update invoice:", error);

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invoice number already exists.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update invoice.",
      },
      { status: 500 },
    );
  }
}


// DELETE /api/invoices/[id]
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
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

    // Validate invoice ID.
    if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid invoice ID.",
        },
        { status: 400 },
      );
    }

    // Check and delete the invoice atomically.
    const result = await prisma.$transaction(async (tx) => {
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

      // Paid invoices cannot be deleted.
      if (invoice.status === "Paid") {
        return { kind: "paid" as const };
      }

      // Protect invoices with linked financial transactions.
      if (invoice.transaction) {
        return { kind: "linked-transaction" as const };
      }

      await tx.invoice.deleteMany({
        where: {
          id: invoiceId,
          userId: user.id,
        },
      });

      return { kind: "deleted" as const };
    });

    // Handle operation results.
    if (result.kind === "not-found") {
      return NextResponse.json(
        {
          success: false,
          message: "Invoice not found.",
        },
        { status: 404 },
      );
    }

    if (result.kind === "paid") {
      return NextResponse.json(
        {
          success: false,
          message: "Paid invoices cannot be deleted.",
        },
        { status: 409 },
      );
    }

    if (result.kind === "linked-transaction") {
      return NextResponse.json(
        {
          success: false,
          message: "Invoices with recorded payments cannot be deleted.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Invoice deleted successfully.",
    });
  } catch (error) {
    console.error("Failed to delete invoice:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete invoice.",
      },
      { status: 500 },
    );
  }
}

