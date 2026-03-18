export type CreateProductInputDto = {
  genericName: string;
  tenantId: string;
  extraInfo: any | null;
  unitOfMeasurement: string | null;
};

export type CreateProductOutputDto = {
  id: string;
  genericName: string;
  internalCode: number;
};
