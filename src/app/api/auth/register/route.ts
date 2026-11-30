import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth-crypto";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400 },
      );
    }

    const payload = body as Record<string, unknown>;

    const username =
      typeof payload.username === "string"
        ? payload.username.trim().toLowerCase()
        : "";

    const email =
      typeof payload.email === "string"
        ? payload.email.trim().toLowerCase()
        : "";

    const password =
      typeof payload.password === "string"
        ? payload.password
        : "";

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

    if (!username || !email || !password || !companyName || !taxId || !currency) {
      return NextResponse.json(
        { success: false, message: "All fields are required." },
        { status: 400 },
      );
    }

    if (username.length < 3 || username.length > 100) {
      return NextResponse.json(
        {
          success: false,
          message: "Username must be between 3 and 100 characters.",
        },
        { status: 400 },
      );
    }

    if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, message: "Please provide a valid email address." },
        { status: 400 },
      );
    }

    if (password.length < 8 || password.length > 128) {
      return NextResponse.json(
        {
          success: false,
          message: "Password must contain between 8 and 128 characters.",
        },
        { status: 400 },
      );
    }

    if (companyName.length > 150 || taxId.length > 100 || currency.length > 10) {
      return NextResponse.json(
        {
          success: false,
          message: "Company name, tax ID, or currency is too long.",
        },
        { status: 400 },
      );
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ username }, { email }],
      },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          message: "Username or email is already registered.",
        },
        { status: 409 },
      );
    }

    const passwordHash = await hashPassword(password);

    const defaultAccounts = [
      // Assets
      { accountName: "Cash on Hand", accountType: "ASSET" },
      { accountName: "Bank Account", accountType: "ASSET" },
      { accountName: "Accounts Receivable", accountType: "ASSET" },
      { accountName: "Office Equipment", accountType: "ASSET" },

      // Liabilities
      { accountName: "Accounts Payable", accountType: "LIABILITY" },
      { accountName: "Business Loan Payable", accountType: "LIABILITY" },

      // Equity
      { accountName: "Owner's Capital", accountType: "EQUITY" },

      // Income
      { accountName: "Sales Revenue", accountType: "INCOME" },
      { accountName: "Service Revenue", accountType: "INCOME" },
      { accountName: "Other Income", accountType: "INCOME" },

      // Expenses
      { accountName: "Cost of Goods Sold", accountType: "EXPENSE" },
      { accountName: "Rent Expense", accountType: "EXPENSE" },
      { accountName: "Operating Utilities", accountType: "EXPENSE" },
      { accountName: "Salaries & Wages", accountType: "EXPENSE" },
      { accountName: "Office Supplies", accountType: "EXPENSE" },
      { accountName: "Transportation", accountType: "EXPENSE" },
      { accountName: "Marketing & Advertising", accountType: "EXPENSE" },
      { accountName: "Internet & Telephone", accountType: "EXPENSE" },
      { accountName: "Repairs & Maintenance", accountType: "EXPENSE" },
      { accountName: "Bank Charges", accountType: "EXPENSE" },
      { accountName: "Miscellaneous Expense", accountType: "EXPENSE" },
    ];

    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          username,
          email,
          passwordHash,
          profile: {
            create: {
              companyName,
              taxId,
              currency,
            },
          },
        },
        select: {
          id: true,
          username: true,
          email: true,
          profile: {
            select: {
              companyName: true,
              currency: true,
            },
          },
        },
      });

      await tx.account.createMany({
        data: defaultAccounts.map((account) => ({
          ...account,
          userId: newUser.id,
        })),
      });

      return newUser;
    });

    return NextResponse.json(
      {
        success: true,
        message: "Account registered successfully.",
        data: user,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request." },
        { status: 400 },
      );
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Username or email is already registered.",
        },
        { status: 409 },
      );
    }

    console.error("Registration failed:", error);

    return NextResponse.json(
      { success: false, message: "Failed to register account." },
      { status: 500 },
    );
  }
}