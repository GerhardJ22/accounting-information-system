import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import type {
  Supplier,
  CreateSupplierApiResponse,
  SupplierApiErrorResponse,
} from "@/types/supplier";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// PUT /api/supplier/[id]
export async function PUT(
  request: Request,
  { params }: RouteContext,
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json<SupplierApiErrorResponse>(
        {
          success: false,
          message: "Not authenticated.",
        },
        { status: 401 },
      );
    }

    const { id: rawId } = await params;
    const supplierId = Number(rawId);

    if (!Number.isSafeInteger(supplierId) || supplierId <= 0) {
      return NextResponse.json<SupplierApiErrorResponse>(
        {
          success: false,
          message: "Invalid supplier ID.",
        },
        { status: 400 },
      );
    }

    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return NextResponse.json<SupplierApiErrorResponse>(
        {
          success: false,
          message: "Invalid supplier input.",
        },
        { status: 400 },
      );
    }

    const input = body as Record<string, unknown>;

    if (
      typeof input.companyName !== "string" ||
      input.companyName.trim().length === 0 ||
      input.companyName.trim().length > 150 ||
      (input.email !== undefined &&
        input.email !== null &&
        (typeof input.email !== "string" ||
          input.email.length > 255)) ||
      (input.contactNumber !== undefined &&
        input.contactNumber !== null &&
        (typeof input.contactNumber !== "string" ||
          input.contactNumber.length > 30)) ||
      (input.address !== undefined &&
        input.address !== null &&
        typeof input.address !== "string")
    ) {
      return NextResponse.json<SupplierApiErrorResponse>(
        {
          success: false,
          message: "Invalid supplier input.",
        },
        { status: 400 },
      );
    }

    const result = await prisma.supplier.updateMany({
      where: {
        id: supplierId,
        userId: user.id,
      },
      data: {
        companyName: input.companyName.trim(),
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
      },
    });

    if (result.count === 0) {
      return NextResponse.json<SupplierApiErrorResponse>(
        {
          success: false,
          message: "Supplier not found.",
        },
        { status: 404 },
      );
    }

    const supplier = await prisma.supplier.findFirst({
      where: {
        id: supplierId,
        userId: user.id,
      },
    });

    if (!supplier) {
      return NextResponse.json<SupplierApiErrorResponse>(
        {
          success: false,
          message: "Supplier not found.",
        },
        { status: 404 },
      );
    }

    const data: Supplier = {
      id: supplier.id,
      userId: supplier.userId,
      companyName: supplier.companyName,
      email: supplier.email,
      contactNumber: supplier.contactNumber,
      address: supplier.address,
    };

    const response: CreateSupplierApiResponse = {
      success: true,
      data,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Failed to update supplier:", error);

    return NextResponse.json<SupplierApiErrorResponse>(
      {
        success: false,
        message: "Failed to update supplier.",
      },
      { status: 500 },
    );
  }
}

// DELETE /api/supplier/[id]
export async function DELETE(
  _request: Request,
  { params }: RouteContext,
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json<SupplierApiErrorResponse>(
        {
          success: false,
          message: "Not authenticated.",
        },
        { status: 401 },
      );
    }

    const { id: rawId } = await params;
    const supplierId = Number(rawId);

    if (!Number.isSafeInteger(supplierId) || supplierId <= 0) {
      return NextResponse.json<SupplierApiErrorResponse>(
        {
          success: false,
          message: "Invalid supplier ID.",
        },
        { status: 400 },
      );
    }

    // Find the supplier and count its related transactions.
    const supplier = await prisma.supplier.findFirst({
      where: {
        id: supplierId,
        userId: user.id,
      },
      select: {
        id: true,
        _count: {
          select: {
            transactions: true,
          },
        },
      },
    });

    if (!supplier) {
      return NextResponse.json<SupplierApiErrorResponse>(
        {
          success: false,
          message: "Supplier not found.",
        },
        { status: 404 },
      );
    }

    // Preserve suppliers that have transaction history.
    if (supplier._count.transactions > 0) {
      return NextResponse.json<SupplierApiErrorResponse>(
        {
          success: false,
          message:
            `Cannot delete this supplier because it has ${supplier._count.transactions} linked transaction(s).`,
        },
        { status: 409 },
      );
    }

    const result = await prisma.supplier.deleteMany({
      where: {
        id: supplierId,
        userId: user.id,
      },
    });

    if (result.count === 0) {
      return NextResponse.json<SupplierApiErrorResponse>(
        {
          success: false,
          message: "Supplier not found.",
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Supplier deleted successfully.",
    });
  } catch (error) {
    // Protect against a transaction being linked during deletion.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2003"
    ) {
      return NextResponse.json<SupplierApiErrorResponse>(
        {
          success: false,
          message:
            "Cannot delete this supplier because it is linked to existing transactions.",
        },
        { status: 409 },
      );
    }

    console.error("Failed to delete supplier:", error);

    return NextResponse.json<SupplierApiErrorResponse>(
      {
        success: false,
        message: "Failed to delete supplier.",
      },
      { status: 500 },
    );
  }
}