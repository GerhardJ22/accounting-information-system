import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import type {
  Customer,
  CreateCustomerApiResponse,
  ApiErrorResponse,
} from "@/types/customer";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// PUT /api/customer/[id]
export async function PUT(
  request: Request,
  { params }: RouteContext,
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Not authenticated.",
        } satisfies ApiErrorResponse,
        { status: 401 },
      );
    }

    const { id: rawId } = await params;
    const customerId = Number(rawId);

    if (!Number.isSafeInteger(customerId) || customerId <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid customer ID.",
        } satisfies ApiErrorResponse,
        { status: 400 },
      );
    }

    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid customer input.",
        } satisfies ApiErrorResponse,
        { status: 400 },
      );
    }

    const input = body as Record<string, unknown>;

    if (
      typeof input.name !== "string" ||
      input.name.trim().length === 0 ||
      input.name.trim().length > 150 ||
      (input.email !== undefined &&
        input.email !== null &&
        (typeof input.email !== "string" || input.email.length > 255)) ||
      (input.contactNumber !== undefined &&
        input.contactNumber !== null &&
        (typeof input.contactNumber !== "string" ||
          input.contactNumber.length > 30)) ||
      (input.address !== undefined &&
        input.address !== null &&
        typeof input.address !== "string") ||
      (input.status !== "ACTIVE" && input.status !== "INACTIVE")
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid customer input.",
        } satisfies ApiErrorResponse,
        { status: 400 },
      );
    }

    const result = await prisma.customer.updateMany({
      where: {
        id: customerId,
        userId: user.id,
      },
      data: {
        name: input.name.trim(),
        email:
          typeof input.email === "string"
            ? input.email.trim() || null
            : null,
        contactNumber:
          typeof input.contactNumber === "string"
            ? input.contactNumber.trim() || null
            : null,
        address:
          typeof input.address === "string"
            ? input.address.trim() || null
            : null,
        status: input.status as Customer["status"],
      },
    });

    if (result.count === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Customer not found.",
        } satisfies ApiErrorResponse,
        { status: 404 },
      );
    }

    const customer = await prisma.customer.findFirst({
      where: {
        id: customerId,
        userId: user.id,
      },
    });

    if (!customer) {
      return NextResponse.json(
        {
          success: false,
          message: "Customer not found.",
        } satisfies ApiErrorResponse,
        { status: 404 },
      );
    }

    const data: Customer = {
      id: customer.id,
      userId: customer.userId,
      name: customer.name,
      email: customer.email,
      contactNumber: customer.contactNumber,
      address: customer.address,
      status: customer.status,
    };

    const response: CreateCustomerApiResponse = {
      success: true,
      data,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Failed to update customer:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update customer.",
      } satisfies ApiErrorResponse,
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: RouteContext,
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Not authenticated.",
        } satisfies ApiErrorResponse,
        { status: 401 },
      );
    }

    const { id: rawId } = await params;
    const customerId = Number(rawId);

    if (!Number.isSafeInteger(customerId) || customerId <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid customer ID.",
        } satisfies ApiErrorResponse,
        { status: 400 },
      );
    }

    const customer = await prisma.customer.findFirst({
      where: {
        id: customerId,
        userId: user.id,
      },
      select: {
        id: true,
        _count: {
          select: {
            invoices: true,
            transactions: true,
          },
        },
      },
    });

    if (!customer) {
      return NextResponse.json(
        {
          success: false,
          message: "Customer not found.",
        } satisfies ApiErrorResponse,
        { status: 404 },
      );
    }

    const { invoices, transactions } = customer._count;

    if (invoices > 0 || transactions > 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            `This customer cannot be deleted because they have ` +
            `${invoices} invoice(s) and ${transactions} transaction(s). ` +
            "Consider changing their status to inactive instead.",
        } satisfies ApiErrorResponse,
        { status: 409 },
      );
    }

    await prisma.customer.deleteMany({
      where: {
        id: customerId,
        userId: user.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Customer deleted successfully.",
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This customer has related accounting records and cannot be deleted.",
        } satisfies ApiErrorResponse,
        { status: 409 },
      );
    }

    console.error("Failed to delete customer:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete customer.",
      } satisfies ApiErrorResponse,
      { status: 500 },
    );
  }
}