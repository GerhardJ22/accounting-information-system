import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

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
      select: {
        companyName: true,
        taxId: true,
        currency: true,
      },
    });

    if (!profile) {
      return NextResponse.json(
        { success: false, message: "Business profile not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        ...profile,
        username: user.username,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Failed to fetch settings:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch settings." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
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

    const payload = body as Record<string, unknown>;

    const companyName =
      typeof payload.companyName === "string"
        ? payload.companyName.trim()
        : "";

    const taxId =
      typeof payload.taxId === "string"
        ? payload.taxId.trim()
        : "";

    const currency =
      typeof payload.currency === "string"
        ? payload.currency.trim().toUpperCase()
        : "";

    if (!companyName || !currency) {
      return NextResponse.json(
        {
          success: false,
          message: "Company name and currency are required.",
        },
        { status: 400 },
      );
    }

    if (companyName.length > 150 || taxId.length > 100) {
      return NextResponse.json(
        {
          success: false,
          message: "Company name or tax ID is too long.",
        },
        { status: 400 },
      );
    }

    if (!/^[A-Z]{3}$/.test(currency)) {
      return NextResponse.json(
        { success: false, message: "Invalid currency code." },
        { status: 400 },
      );
    }

    const profile = await prisma.userProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        companyName,
        taxId: taxId || null,
        currency,
      },
      update: {
        companyName,
        taxId: taxId || null,
        currency,
      },
      select: {
        companyName: true,
        taxId: true,
        currency: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Business profile updated successfully.",
      data: profile,
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request." },
        { status: 400 },
      );
    }

    console.error("Failed to update settings:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update settings." },
      { status: 500 },
    );
  }
}
