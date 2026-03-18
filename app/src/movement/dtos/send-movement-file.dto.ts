export type SendMovementFileInputDto = {
  fileName: string;
};

export type SendMovementFileOutputDto = {
  file: Buffer;
  fileName: string;
};
