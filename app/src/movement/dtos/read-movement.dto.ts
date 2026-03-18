import { MovementSituation, MovementType } from "../types";

export type GetMovementInputDto = {
  firstDate: Date;
  lastDate: Date;
  tenantId: string;
  productsIds: string[] | null;
};

export type GetMovementProductOutputDto = {
  genericName: string;
  internalCode: number;
  unitOfMeasurement: string | null;
  balance: number;
  createdAt: string;
  updatedAt: string | null;
};

export type GetMovementReponsibleUserOutputDto = {
  phone: string;
  name: string | null;
};

export type GetMovementOutputDto = {
  id: string;
  type: MovementType;
  situation: MovementSituation;
  product: GetMovementProductOutputDto;
  responsibleUser: GetMovementReponsibleUserOutputDto;
  quantity: number;
  description: string | null;
  createdAt: string;
  updatedAt: string | null;
};
