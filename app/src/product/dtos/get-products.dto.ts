export type GetProductsInputDto = {
  tenantId: string;
  // if the user is searching for multiple specific names
  genericNames: string[] | null;
  // if the user is searching for products by his internal code
  internalCodes: number[] | null;
  // if the user is searching for multiple specific products like, 'i want jeans and shirts' so the AI is going to get the 'jeans' and 'shirts' as keywords
  keywords: string[] | null;
};

export type GetProductsOutputDtoItem = {
  id: string;
  genericName: string;
  totalQuantityOfInputs: number;
  totalQuantityOfOutputs: number;
  internalCode: number;
  balance: number;
  createdAt: string;
  updatedAt: string | null;
};

export type GetProductsOutputDto = {
  items: GetProductsOutputDtoItem[];
};
