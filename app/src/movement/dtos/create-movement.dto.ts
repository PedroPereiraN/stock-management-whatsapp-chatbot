import { MovementSituation, MovementType } from "../types";

export type CreateMovementInputDto = {
  type: MovementType;
  situation: MovementSituation;
  productId: string;
  responsibleUserId: string;
  tenantId: string;
  quantity: number;
  description: string | null;
  movementDate: string;
};

export type CreateMovementOutputDto = {
  id: string;
  movementDate: string;
  situation: MovementSituation;
  quantity: number;
};
