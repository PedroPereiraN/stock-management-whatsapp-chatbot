export type GenerateMovementPdfInputDto = {
  tenantId: string;
  firstDate: string;
  lastDate: string;
  type: "pdf" | "xlsx";
  productsGenericNames: string[] | null;
  productsInternalCodes: number[] | null;
  productsKeywords: string[] | null;
};

export type GenerateMovementPdfOutputDto = {
  buffer: Buffer | null;
  type: "pdf" | "xlsx";
};
