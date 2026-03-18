import { CreateProduct, ProductProps } from "../../types";

export class Product {
  private constructor(private readonly props: ProductProps) {}

  public static create(props: CreateProduct): Product {
    return new Product({
      ...props,
      totalQuantityOfInputs: 0,
      totalQuantityOfOutputs: 0,
      balance: 0,
      internalCode: 0,
      id: crypto.randomUUID().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: null,
    });
  }

  public static with(props: ProductProps): Product {
    return new Product(props);
  }

  public get id(): string {
    return this.props.id;
  }
  public get genericName(): string {
    return this.props.genericName;
  }

  public get totalQuantityOfInputs(): number {
    return this.props.totalQuantityOfInputs;
  }

  public get totalQuantityOfOutputs(): number {
    return this.props.totalQuantityOfOutputs;
  }
  public get balance(): number {
    return this.props.balance;
  }

  public get tenantId(): string {
    return this.props.tenantId;
  }

  public get extraInfo(): any | null {
    return this.props.extraInfo;
  }

  public get internalCode(): number {
    return this.props.internalCode;
  }

  public get unitOfMeasurement(): string | null {
    return this.props.unitOfMeasurement;
  }

  public get createdAt(): string {
    return this.props.createdAt;
  }

  public get updatedAt(): string | null {
    return this.props.updatedAt;
  }
}
