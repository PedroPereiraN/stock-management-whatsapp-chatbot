import type { MovementType, MovementSituation } from "./index";

export type MovementProps = {
  id: string;
  type: MovementType;
  situation: MovementSituation;
  productId: string;
  tenantId: string;
  responsibleUserId: string;
  quantity: number;
  description: string | null;
  movementDate: string;
  createdAt: string;
  updatedAt: string | null;
};
