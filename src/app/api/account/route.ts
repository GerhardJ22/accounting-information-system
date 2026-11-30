import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import type { AccountApiErrorResponse } from "@/types/account";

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

    const accounts = await prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { id: "asc" },
    });

    return NextResponse.json({ success: true, data: accounts });
  } catch (error) {
    console.error("Failed to fetch accounts:", error);

    return NextResponse.json<AccountApiErrorResponse>(
      { success: false, message: "Failed to fetch accounts." },
      { status: 500 },
    );
  }
}
