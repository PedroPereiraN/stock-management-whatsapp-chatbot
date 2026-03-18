import type {
  MovementProps,
  MovementType,
  MovementSituation,
  CreateMovement,
} from "../../types";

export class Movement {
  private constructor(private readonly props: MovementProps) {}

  public static create(props: CreateMovement): Movement {
    return new Movement({
      ...props,
      id: crypto.randomUUID().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: null,
    });
  }

  public static with(props: MovementProps): Movement {
    return new Movement(props);
  }

  public get id(): string {
    return this.props.id;
  }

  public get type(): MovementType {
    return this.props.type;
  }
  public get situation(): MovementSituation {
    return this.props.situation;
  }

  public get productId(): string {
    return this.props.productId;
  }

  public get responsibleUserId(): string {
    return this.props.responsibleUserId;
  }

  public get tenantId(): string {
    return this.props.tenantId;
  }

  public get quantity(): number {
    return this.props.quantity;
  }

  public get description(): string | null {
    return this.props.description;
  }

  public get movementDate(): string {
    return this.props.movementDate;
  }

  public get createdAt(): string {
    return this.props.createdAt;
  }

  public get updatedAt(): string | null {
    return this.props.updatedAt;
  }
}
