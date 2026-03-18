import { Request, Response } from "express";
import { HttpMethod, Route } from "../../infra/api/route";
import { AuthUserUsecase } from "../usecases/auth-user.usecase";

export class AuthUserRoute implements Route {
  private constructor(
    private readonly path: string,
    private readonly method: HttpMethod,
    private readonly authenticateUserUsecase: AuthUserUsecase,
  ) {}

  public static create(usecase: AuthUserUsecase) {
    return new AuthUserRoute("/users/auth", HttpMethod.POST, usecase);
  }

  public getHandler() {
    return async (request: Request, response: Response) => {
      const { phone } = request.query;

      if (!phone) {
        response.status(400).json({
          message: "Phone not informed",
        });
        return;
      }

      if (typeof phone !== "string") {
        response.status(400).json({
          message: "Inform only one phone at a time",
        });
        return;
      }

      const output = await this.authenticateUserUsecase
        .execute({ phone })
        .catch((err) => {
          response.status(500).json({
            message: err.message,
          });
        });

      if (!output) return;

      response.status(200).json(output);
    };
  }

  public getPath(): string {
    return this.path;
  }

  public getMethod(): HttpMethod {
    return this.method;
  }
}
