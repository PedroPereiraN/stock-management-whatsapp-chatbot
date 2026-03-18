import { User } from "../entity/user.entity";

export interface UserGateway {
  findByPhone(phone: string): Promise<User | null>;
}
