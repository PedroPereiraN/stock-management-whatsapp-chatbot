import { User } from "../domain/entity/user.entity";

export type AuthInputDto = {
  phone: string;
};

export type AuthOutputDto = {
  user: User | null;
};
