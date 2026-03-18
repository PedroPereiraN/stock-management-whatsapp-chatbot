import { GetProductsInputDto } from "../../dtos";
import { Product } from "../entity/product.entity";

export interface ProductGateway {
  saveMultiple(products: Product[]): Promise<Product[]>;
  findById({
    id,
    tenantId,
  }: {
    id: string;
    tenantId: string;
  }): Promise<Product | null>;

  getProducts(data: GetProductsInputDto): Promise<Product[]>;
  findByInternalCode(data: {
    internalCode: number;
    tenantId: string;
  }): Promise<Product | null>;
}
