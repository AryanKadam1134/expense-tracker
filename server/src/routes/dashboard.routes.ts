import { Router } from "express";

import { getDashboard } from "../controllers/dashboard.controller.ts";
import { verifyUser } from "../middlewares/auth.middleware.ts";

const dashboardRouter = Router();

dashboardRouter.use(verifyUser);

dashboardRouter.get("/", getDashboard);

export default dashboardRouter;
