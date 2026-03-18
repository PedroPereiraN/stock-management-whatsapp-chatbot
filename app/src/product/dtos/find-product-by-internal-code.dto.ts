export type FindProductByInternalCodeInputDto = {
  internalCode: number;
  tenantId: string;
};

export type FindProductByInternalCodeOutputDto = {
  id: string;
  genericName: string;
  totalQuantityOfInputs: number;
  totalQuantityOfOutputs: number;
  balance: number;
  extraInfo: any | null;
  createdAt: string;
  updatedAt: string | null;
};
