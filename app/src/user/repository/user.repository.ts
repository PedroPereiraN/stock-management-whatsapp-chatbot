import { PrismaClient } from "@prisma/client/extension";
import { UserGateway } from "../domain/gateway/user.gateway";
import { User } from "../domain/entity/user.entity";

export class UserRepositoryPrisma implements UserGateway {
  private constructor(private readonly prismaClient: PrismaClient) {}

  public static create(client: PrismaClient) {
    return new UserRepositoryPrisma(client);
  }

  public async findByPhone(phone: string): Promise<User | null> {
    const u = await this.prismaClient.user.findUnique({
      where: {
        phone,
      },
    });

    if (!u) {
      return null;
    }

    const user = User.with({
      id: u.id,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
      name: u.name,
      phone: u.phone,
      tenantId: u.tenantId,
    });

    return user;
  }
}
