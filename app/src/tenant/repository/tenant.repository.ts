import { PrismaClient } from "@prisma/client/extension";
import { TenantGateway } from "../domain/gateway/tenant.gateway";
import { Tenant } from "../domain/entity/tenant.entity";

export class TenantRepositoryPrisma implements TenantGateway {
  private constructor(private readonly prismaClient: PrismaClient) {}

  public static create(client: PrismaClient): TenantRepositoryPrisma {
    return new TenantRepositoryPrisma(client);
  }

  public async findById(id: string): Promise<Tenant | null> {
    const t = await this.prismaClient.tenant.findUnique({
      where: {
        id,
      },
    });

    if (!t) {
      return null;
    }

    const tenant = Tenant.with(t);

    return tenant;
  }
}
