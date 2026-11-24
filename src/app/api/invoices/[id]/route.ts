import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// Temporary demo user until authentication is implemented.
const DEMO_USER_ID = 1;

// GET /api/invoices/[id]
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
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
        userId: DEMO_USER_ID,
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