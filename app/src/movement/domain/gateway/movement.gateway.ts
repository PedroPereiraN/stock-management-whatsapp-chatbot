import { GetMovementInputDto, GetMovementOutputDto } from "../../dtos";
import { Movement } from "../entity/movement.entity";

export interface MovementGateway {
  saveMultiple(data: { movements: Movement[] }): Promise<void>;
  getMovementsByPeriod(
    data: GetMovementInputDto,
  ): Promise<GetMovementOutputDto[]>;
}
