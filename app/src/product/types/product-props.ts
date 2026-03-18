export type ProductProps = {
  id: string;
  genericName: string;
  internalCode: number;
  totalQuantityOfInputs: number;
  totalQuantityOfOutputs: number;
  unitOfMeasurement: string | null;
  balance: number;
  tenantId: string;
  extraInfo: any | null;
  createdAt: string;
  updatedAt: string | null;
};
