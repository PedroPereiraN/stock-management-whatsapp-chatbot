import { MovementSituation } from "../movement/types";

export type MovementSituationPtBr =
  | "Compra"
  | "Venda"
  | "Devolução"
  | "Doação"
  | "Ajuste manual"
  | "Perca"
  | "Consumo próprio";

export const MovementSituationPtBrRecord: Record<
  MovementSituation,
  MovementSituationPtBr
> = {
  buy: "Compra",
  sell: "Venda",
  return: "Devolução",
  donation: "Doação",
  adjustment: "Ajuste manual",
  loss: "Perca",
  consumption: "Consumo próprio",
};

export const translateMovementSituationToPtBr = (
  situation: MovementSituation,
): MovementSituationPtBr => {
  return MovementSituationPtBrRecord[situation];
};
