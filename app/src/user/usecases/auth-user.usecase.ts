import type { AuthInputDto, AuthOutputDto } from "../dtos";
import { Usecase } from "../../usecase/usecase";
import { UserGateway } from "../domain/gateway/user.gateway";
import { User } from "../domain/entity/user.entity";

export class AuthUserUsecase implements Usecase<AuthInputDto, AuthOutputDto> {
  private constructor(private readonly userGateway: UserGateway) {}

  public static create(gateway: UserGateway): AuthUserUsecase {
    return new AuthUserUsecase(gateway);
  }

  public async execute({ phone }: AuthInputDto): Promise<AuthOutputDto> {
    const findUser = await this.userGateway.findByPhone(phone);

    return {
      user: findUser,
    };
  }
}
