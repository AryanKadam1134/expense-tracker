import { Router } from "express";

import { verifyUser } from "../middlewares/auth.middleware.ts";

import {
  changePassword,
  checkPassword,
  forgotPassword,
  getUserSessions,
  googleAuth,
  loginUser,
  logoutUser,
  removeSession,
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

authRouter.route("/check-password").get(verifyUser, checkPassword);

authRouter.route("/sessions").get(verifyUser, getUserSessions);

authRouter.route("/remove-session").post(verifyUser, removeSession);

authRouter.route("/password").patch(verifyUser, changePassword);

authRouter.route("/refresh-session").post(refreshSession);

authRouter.route("/forgot-password").post(forgotPassword);

authRouter.route("/verify-otp").post(verifyOTP);

authRouter.route("/reset-password").patch(resetPassword);

export default authRouter;
