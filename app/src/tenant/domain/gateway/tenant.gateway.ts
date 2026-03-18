import { Tenant } from "../entity/tenant.entity";

export interface TenantGateway {
  findById(id: string): Promise<Tenant | null>;
}
