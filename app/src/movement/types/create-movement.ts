import type { MovementType, MovementSituation } from "./index";

export type CreateMovement = {
  type: MovementType;
  situation: MovementSituation;
  productId: string;
  responsibleUserId: string;
  tenantId: string;
  quantity: number;
  description: string | null;
  movementDate: string;
};
