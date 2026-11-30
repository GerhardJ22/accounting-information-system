import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import type {
  CreateSupplierInput,
  SupplierApiErrorResponse,
} from "@/types/supplier";

export const runtime = "nodejs";

// GET /api/supplier
export async function GET() {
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

    const suppliers = await prisma.supplier.findMany({
      where: {
        userId: user.id,
      },
      orderBy: {
        id: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      data: suppliers,
    });
  } catch (error) {
    console.error("Failed to fetch suppliers:", error);

    return NextResponse.json<SupplierApiErrorResponse>(
      {
        success: false,
        message: "Failed to fetch suppliers.",
      },
      { status: 500 },
    );
  }
}

// POST /api/supplier
export async function POST(request: Request) {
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

    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("companyName" in body) ||
      typeof body.companyName !== "string" ||
      body.companyName.trim() === ""
    ) {
      return NextResponse.json<SupplierApiErrorResponse>(
        {
          success: false,
          message: "Company name is required.",
        },
        { status: 400 },
      );
    }

    const input = body as CreateSupplierInput;

    const optionalFields = [
      input.email,
      input.contactNumber,
      input.address,
    ];

    if (
      optionalFields.some(
        (field) =>
          field !== undefined &&
          field !== null &&
          typeof field !== "string",
      )
    ) {
      return NextResponse.json<SupplierApiErrorResponse>(
        {
          success: false,
          message: "Optional fields must be strings or null.",
        },
        { status: 400 },
      );
    }

    const supplier = await prisma.supplier.create({
      data: {
        userId: user.id,
        companyName: input.companyName.trim(),
        email: input.email?.trim() || null,
        contactNumber: input.contactNumber?.trim() || null,
        address: input.address?.trim() || null,
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: supplier,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to create supplier:", error);

    return NextResponse.json<SupplierApiErrorResponse>(
      {
        success: false,
        message: "Failed to create supplier.",
      },
      { status: 500 },
    );
  }
}