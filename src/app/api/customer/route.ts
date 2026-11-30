import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import type {
  Customer,
  CreateCustomerInput,
  CustomerApiResponse,
  CreateCustomerApiResponse,
  ApiErrorResponse,
} from "@/types/customer";

export const runtime = "nodejs";

// GET /api/customer
// Supports: ?status=ACTIVE, ?status=INACTIVE, ?status=ALL
export async function GET(request: Request) {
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

    const { searchParams } = new URL(request.url);
    const rawStatus = searchParams.get("status");

    if (
      rawStatus &&
      rawStatus !== "ALL" &&
      rawStatus !== "ACTIVE" &&
      rawStatus !== "INACTIVE"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid customer status filter.",
        } satisfies ApiErrorResponse,
        { status: 400 },
      );
    }

    const customerStatus =
      rawStatus === "ACTIVE" || rawStatus === "INACTIVE"
        ? rawStatus
        : undefined;

    const customers = await prisma.customer.findMany({
      where: {
        userId: user.id,
        ...(customerStatus ? { status: customerStatus } : {}),
      },
      orderBy: {
        id: "desc",
      },
    });

    const data: Customer[] = customers.map((customer) => ({
      id: customer.id,
      userId: customer.userId,
      name: customer.name,
      email: customer.email,
      contactNumber: customer.contactNumber,
      address: customer.address,
      status: customer.status,
    }));

    const response: CustomerApiResponse = {
      success: true,
      data,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Failed to fetch customers:", error);

    const response: ApiErrorResponse = {
      success: false,
      message: "Failed to fetch customers.",
    };

    return NextResponse.json(response, { status: 500 });
  }
}

// POST /api/customer
export async function POST(request: Request) {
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

    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("name" in body) ||
      typeof body.name !== "string" ||
      body.name.trim().length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Customer name is required.",
        } satisfies ApiErrorResponse,
        { status: 400 },
      );
    }

    const input = body as CreateCustomerInput;

    if (
      (input.email !== undefined &&
        input.email !== null &&
        typeof input.email !== "string") ||
      (input.contactNumber !== undefined &&
        input.contactNumber !== null &&
        typeof input.contactNumber !== "string") ||
      (input.address !== undefined &&
        input.address !== null &&
        typeof input.address !== "string") ||
      (input.status !== undefined &&
        input.status !== "ACTIVE" &&
        input.status !== "INACTIVE")
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid customer input.",
        } satisfies ApiErrorResponse,
        { status: 400 },
      );
    }

    const customer = await prisma.customer.create({
      data: {
        userId: user.id,
        name: input.name.trim(),
        email: input.email?.trim() || null,
        contactNumber: input.contactNumber?.trim() || null,
        address: input.address?.trim() || null,
        status: input.status ?? "ACTIVE",
      },
    });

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

    return NextResponse.json(response, { status: 201 });
  } catch (error) {
    console.error("Failed to create customer:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to create customer.",
      } satisfies ApiErrorResponse,
      { status: 500 },
    );
  }
}