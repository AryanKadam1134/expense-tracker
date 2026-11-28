import { Router } from "express";

import { verifyUser } from "../middlewares/auth.middleware.ts";

import {
  forgotPassword,
  googleAuth,
  loginUser,
  logoutUser,
  refreshSession,
  registerUser,
  resetPassword,
  verifyOTP,
} from "../controllers/auth.controller.ts";

const authRouter = Router();

authRouter.route("/google").post(googleAuth);

authRouter.route("/register").post(registerUser);

authRouter.route("/login").post(loginUser);

authRouter.route("/logout").post(verifyUser, logoutUser);

authRouter.route("/refresh-session").post(refreshSession);

authRouter.route("/forgot-password").post(forgotPassword);

authRouter.route("/verify-otp").post(verifyOTP);

authRouter.route("/reset-password").patch(resetPassword);

export default authRouter;
