/*
  Warnings:

  - A unique constraint covering the columns `[tenantId,internalCode]` on the table `Product` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `internalCode` to the `Product` table without a default value. This is not possible if the table is not empty.
  - Added the required column `movementDate` to the `ProductMovement` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "internalCode" INTEGER NOT NULL,
ADD COLUMN     "unitOfMeasurement" TEXT;

-- AlterTable
ALTER TABLE "ProductMovement" ADD COLUMN     "movementDate" TIMESTAMP(3) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Product_tenantId_internalCode_key" ON "Product"("tenantId", "internalCode");
