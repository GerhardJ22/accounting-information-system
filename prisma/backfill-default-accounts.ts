import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not defined.");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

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

async function main() {
  console.log("Starting default account backfill...");

  // Only find users who currently have no accounts.
  const users = await prisma.user.findMany({
    where: {
      accounts: {
        none: {},
      },
    },
    select: {
      id: true,
      username: true,
    },
  });

  if (users.length === 0) {
    console.log("No users need default accounts.");
    return;
  }

  for (const user of users) {
    await prisma.$transaction(async (tx) => {
      await tx.account.createMany({
        data: defaultAccounts.map((account) => ({
          ...account,
          userId: user.id,
        })),
      });
    });

    console.log(
      `Created ${defaultAccounts.length} accounts for ${user.username}.`,
    );
  }

  console.log("Default account backfill completed.");
}

main()
  .catch((error) => {
    console.error("Default account backfill failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
