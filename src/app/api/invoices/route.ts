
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
