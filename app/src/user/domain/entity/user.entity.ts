import type { UserProps } from "../../types";

export class User {
  private constructor(private props: UserProps) {}

  public static with(props: UserProps): User {
    return new User(props);
  }

  public get phone(): string {
    return this.props.phone;
  }

  public get id(): string {
    return this.props.id;
  }

  public get name(): string | null {
    return this.props.name;
  }

  public get tenantId(): string {
    return this.props.tenantId;
  }

  public get createdAt(): string {
    return this.props.createdAt;
  }

  public get updatedAt(): string {
    return this.props.createdAt;
  }
}
