import { Api } from "./api";
import express, { Express } from "express";
import { Route } from "./route";
import cors from "cors";
import path from "node:path";

export class ApiExpress implements Api {
  private app: Express;

  private constructor(routes: Route[]) {
    this.app = express();
    this.app.use(express.json());
    this.app.use(cors());

    this.addRoutes(routes);
  }

  public static create(routes: Route[]) {
    return new ApiExpress(routes);
  }

  private addRoutes(routes: Route[]) {
    const staticPath = path.join(__dirname, "..", "..", "pdfs");
    this.app.use("/static", express.static(staticPath));

    console.log(`[STATIC] - ${staticPath}`);

    routes.forEach((route) => {
      const path = route.getPath();
      const method = route.getMethod();
      const handler = route.getHandler();
      this.app[method](path, handler);
      console.log(`[${method.toUpperCase()}] - ${path}`);
    });
  }

  public start(port: number) {
    this.app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  }
}
