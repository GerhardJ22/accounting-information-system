-- CreateEnum
CREATE TYPE "CustomerStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- AlterTable
ALTER TABLE "CUSTOMERS" ADD COLUMN     "status" "CustomerStatus" NOT NULL DEFAULT 'ACTIVE';
