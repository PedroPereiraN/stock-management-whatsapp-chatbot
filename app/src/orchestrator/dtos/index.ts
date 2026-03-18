import { User } from "../../user/domain/entity/user.entity";

export interface OrchestratorInputDto {
  jid: string;
  user: User;
  userMessage: string;
}

export type OrchestratorOutputDto = void;
