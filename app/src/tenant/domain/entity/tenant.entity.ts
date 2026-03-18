import type { TenantProps } from "../../types";

export class Tenant {
  private constructor(private readonly props: TenantProps) {}

  public static with(props: TenantProps): Tenant {
    return new Tenant(props);
  }

  public get id(): string {
    return this.props.id;
  }

  public get name(): string {
    return this.props.name;
  }
}
