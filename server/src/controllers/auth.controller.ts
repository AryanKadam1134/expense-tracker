import { Request, Response } from "express";
import { Types } from "mongoose";
import jwt, { JwtPayload } from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";

import { User } from "../models/user.model.ts";

import ApiRes from "../utils/ApiRes.ts";
import ApiError from "../utils/ApiError.ts";
import { getEnv } from "../utils/getEnv.ts";
import { asynchandler } from "../utils/asynchandler.ts";
import { shootEmail } from "../utils/resendMailShooter.ts";
import {
  passwordChangedTemplate,
  resetPasswordOTPTemplate,
} from "../utils/emailTemplates.ts";

import {
  SESSION_COOKIE_OPTIONS,
  REFRESH_TOKEN_COOKIE_OPTIONS,
} from "../contants.ts";

const healthCheck = async (req: Request, res: Response) => {
  return res.status(200).json(new ApiRes(200, {}, "OK"));
};

const generateAccessAndRefreshToken = async (
  userId: string | Types.ObjectId,
  req: Request,
): Promise<{ accessToken: string; refreshToken: string } | undefined> => {
  if (!userId) return;

  const rawDeviceId = req.headers["x-device-id"];
  const deviceId = Array.isArray(rawDeviceId) ? rawDeviceId[0] : rawDeviceId;

  if (!deviceId) {
    throw new ApiError(400, "Device ID missing!");
  }

  const rawUserAgent = req.headers["user-agent"];
  const userAgent = Array.isArray(rawUserAgent)
    ? rawUserAgent[0]
    : rawUserAgent;

  const ip = req.ip;
  const createdAt = new Date();

  try {
    const user = await User.findById(userId);

    if (!user) {
      throw new ApiError(404, "User not found!");
    }

    const { accessToken, refreshToken } = user.generateAccessAndRefreshToken();
    const sessions = user.sessions ?? [];

    const existingSessionIndex = sessions.findIndex(
      (session) => session.deviceId === deviceId,
    );

    if (existingSessionIndex !== -1) {
      const session = sessions[existingSessionIndex];
      session.refreshToken = refreshToken;
      session.userAgent = userAgent;
      session.ip = ip;
      session.createdAt = createdAt;
    } else {
      const newSession = {
        refreshToken,
        userAgent,
        ip,
        deviceId,
        rememberMe: req.body.rememberMe ?? false,
        createdAt,
      };

      if (sessions.length < 5) {
        sessions.push(newSession);
      } else {
        const replaceableSessionIndex = sessions.findIndex(
          (session) => session?.rememberMe === true,
        );

        if (replaceableSessionIndex === -1) {
          throw new ApiError(429, "Maximum devices limit reached (5)!");
        }

        sessions[replaceableSessionIndex] = newSession;
      }
    }

    user.sessions = sessions;
    await user.save({ validateBeforeSave: false });

    return { accessToken, refreshToken };
  } catch (error) {
    console.error("Error Generating Access or Refresh Token: ", error);

    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof Error) {
      throw new ApiError(500, error.message);
    }

    throw new ApiError(500, "Error generating access or refresh token!");
  }
};

const googleAuth = asynchandler(async (req, res) => {
  const client = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI,
  );

  const { code, rememberMe } = req.body;

  const deviceId = req.headers["x-device-id"];
  if (!deviceId) {
    throw new ApiError(400, "Device ID missing!");
  }

  if (!code) {
    throw new ApiError(400, "Google authorization code missing!");
  }

  const { tokens } = await client.getToken(code);

  if (!tokens.id_token) {
    throw new ApiError(400, "Google ID token missing!");
  }

  // ✅ Verify token from Google
  const ticket = await client.verifyIdToken({
    idToken: tokens.id_token,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();

  if (!payload) {
    throw new ApiError(401, "Invalid Google ID token payload!");
  }

  const { email, given_name, family_name, sub } = payload;

  if (!email) {
    throw new ApiError(400, "Google account has no email!");
  }

  // ✅ Check if user exists
  let user = await User.findOne({ email });

  // ✅ CASE 1: New user → Register
  if (!user) {
    user = await User.create({
      firstName: given_name || "User",
      lastName: family_name || "",
      username: email.split("@")[0] + "_" + Date.now(), // unique username
      email,
      password: undefined, // IMPORTANT: no password
      googleId: sub,
    });

    // Send email in background (don't await)
    // shootEmail({
    //   to: user.email,
    //   subject: "Welcome to Portfolio SaaS",
    //   html: welcomeUserTemplate(user),
    // }).catch((error) => {
    //   console.error(
    //     "Background: Error sending mail in googleAuth:",
    //     error.message,
    //   );
    // });
  }

  // ✅ CASE 2: Existing user but no googleId → link account
  if (!user.googleId) {
    user.googleId = sub;
    await user.save({ validateBeforeSave: false });
  }

  // ✅ Generate tokens using YOUR system
  const cookieTokens = await generateAccessAndRefreshToken(user._id, req);

  if (!cookieTokens) {
    throw new ApiError(503, "Couldn't generate access or refresh token!");
  }

  const { accessToken, refreshToken } = cookieTokens;

  const loggedUser = await User.findById(user._id).select(
    "-password -sessions -googleId -otp -otpExpiryDate",
  );

  // ✅ SAME cookie logic as your login
  return res
    .status(200)
    .cookie("accessToken", accessToken, SESSION_COOKIE_OPTIONS)
    .cookie(
      "refreshToken",
      refreshToken,
      rememberMe ? REFRESH_TOKEN_COOKIE_OPTIONS : SESSION_COOKIE_OPTIONS,
    )
    .json(new ApiRes(200, loggedUser, "Google auth successful!"));
});

const registerUser = asynchandler(async (req, res) => {
  const { username, email, password, firstName, lastName } = req.body;

  const fieldErrors: Record<string, string[]> = {};

  if (typeof firstName !== "string" || !firstName.trim())
    fieldErrors.firstName = ["First name is required!"];

  if (typeof username !== "string" || !username.trim())
    fieldErrors.username = ["Username is required!"];
  if (typeof username === "string" && username.trim()) {
    if (username.length < 3 || username.length > 30)
      fieldErrors.username = ["Username must be between 3 and 30 characters."];
    else if (!/^[a-zA-Z0-9_-]+$/.test(username))
      fieldErrors.username = [
        "Username can only contain letters, numbers, hyphens, and underscores.",
      ];
  }

  if (typeof email !== "string" || !email.trim())
    fieldErrors.email = ["Email is required!"];
  else if (!/^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/.test(email))
    fieldErrors.email = ["Enter a valid email address."];

  if (typeof password !== "string" || !password)
    fieldErrors.password = ["Password is required!"];
  else if (password.length < 8 || password.length > 16)
    fieldErrors.password = ["Password must be between 8 and 16 characters."];

  if (Object.keys(fieldErrors).length) {
    throw new ApiError(
      400,
      "Please correct the highlighted fields.",
      fieldErrors,
    );
  }

  const userExistsWithUsername = await User.findOne({
    username,
  });

  const userExistsWithEmail = await User.findOne({
    email,
  });

  if (userExistsWithUsername) {
    throw new ApiError(409, "Username already taken!", {
      username: ["Username already exists!"],
    });
  }

  if (userExistsWithEmail) {
    throw new ApiError(409, "User already exist with this email!", {
      email: ["Email already exists!"],
    });
  }

  await User.create({
    username,
    email,
    password,
    firstName,
    lastName,
  });

  return res
    .status(201)
    .json(new ApiRes(201, {}, "user created successfully!"));
});

const loginUser = asynchandler(async (req, res) => {
  const { userCredential, password, rememberMe } = req.body;

  if (!userCredential) {
    throw new ApiError(400, "Username or Email is required!", {
      userCredential: ["Username or email is required!"],
    });
  }

  if (!password) {
    throw new ApiError(400, "Password is required!", {
      password: ["Password is required!"],
    });
  }

  const userExists = await User.findOne({
    $or: [{ username: userCredential }, { email: userCredential }],
  });

  if (!userExists) {
    throw new ApiError(404, "User not found!", {
      userCredential: ["No account matches this username or email!"],
    });
  }

  const isPasswordCorrect = await userExists.isPasswordCorrect(password);

  if (!isPasswordCorrect) {
    throw new ApiError(401, "Invalid password!", {
      password: ["The password is incorrect!"],
    });
  }

  const tokens = await generateAccessAndRefreshToken(userExists._id, req);

  if (!tokens) {
    throw new ApiError(503, "Couldn't generate access or refresh token!");
  }

  const { accessToken, refreshToken } = tokens;

  const loggedUser = await User.findById(userExists._id).select(
    "-password -sessions -googleId -otp -otpExpiryDate",
  );

  if (!loggedUser) {
    throw new ApiError(500, "Error logging in user!");
  }

  return res
    .status(200)
    .cookie("accessToken", accessToken, SESSION_COOKIE_OPTIONS)
    .cookie(
      "refreshToken",
      refreshToken,
      rememberMe ? REFRESH_TOKEN_COOKIE_OPTIONS : SESSION_COOKIE_OPTIONS,
    )
    .json(new ApiRes(200, loggedUser, "user logged in successfully!"));
});

const logoutUser = asynchandler(async (req, res) => {
  const cookiesRefreshToken = req.cookies?.refreshToken;

  await User.findByIdAndUpdate(req.user?._id, {
    $pull: { sessions: { refreshToken: cookiesRefreshToken } },
  });

  return res
    .status(200)
    .clearCookie("accessToken", SESSION_COOKIE_OPTIONS)
    .clearCookie("refreshToken", SESSION_COOKIE_OPTIONS)
    .json(new ApiRes(200, {}, "user logged out successfully!"));
});

const checkPassword = asynchandler(async (req, res) => {
  const user = await User.findById(req.user?._id);

  if (!user) throw new ApiError(404, "User not found!");

  return res
    .status(200)
    .json(new ApiRes(200, Boolean(user.password), "Password status fetched!"));
});

const getUserSessions = asynchandler(async (req, res) => {
  const user = await User.findById(req.user?._id);

  if (!user) throw new ApiError(404, "User not found!");

  const sessions = (user.sessions ?? []).map((session) => ({
    deviceId: session.deviceId,
    userAgent: session.userAgent,
    ip: session.ip,
    rememberMe: session.rememberMe ?? false,
    createdAt: session.createdAt,
  }));

  return res.status(200).json(new ApiRes(200, sessions, "Sessions fetched!"));
});

const removeSession = asynchandler(async (req, res) => {
  const { deviceId } = req.body as { deviceId?: unknown };
  const cookieRefreshToken = req.cookies?.refreshToken;

  if (typeof deviceId !== "string" || !deviceId) {
    throw new ApiError(400, "Device ID is required!", {
      deviceId: ["Session device ID is required!"],
    });
  }

  const user = await User.findById(req.user?._id);
  if (!user) throw new ApiError(404, "User not found!");

  const sessions = user.sessions ?? [];
  const sessionToRemove = sessions.find(
    (session) => session.deviceId === deviceId,
  );

  if (!sessionToRemove) throw new ApiError(404, "Session not found!");

  const isCurrentSession = sessionToRemove.refreshToken === cookieRefreshToken;

  user.sessions = sessions.filter((session) => session.deviceId !== deviceId);
  await user.save({ validateBeforeSave: false });

  if (isCurrentSession) {
    return res
      .status(200)
      .clearCookie("accessToken", SESSION_COOKIE_OPTIONS)
      .clearCookie("refreshToken", SESSION_COOKIE_OPTIONS)
      .json(new ApiRes(200, { isCurrentSession }, "Logged out!"));
  }

  return res
    .status(200)
    .json(new ApiRes(200, { isCurrentSession }, "Session removed!"));
});

const changePassword = asynchandler(async (req, res) => {
  const { old_password, new_password, confirm_password } = req.body as {
    old_password?: unknown;
    new_password?: unknown;
    confirm_password?: unknown;
  };
  const user = await User.findById(req.user?._id);

  if (!user) throw new ApiError(404, "User not found!");

  const errors: Record<string, string[]> = {};
  const hasPassword = Boolean(user.password);

  if (hasPassword && (typeof old_password !== "string" || !old_password))
    errors.old_password = ["Current password is required!"];
  if (typeof new_password !== "string" || !new_password)
    errors.new_password = ["New password is required!"];
  if (typeof confirm_password !== "string" || !confirm_password)
    errors.confirm_password = ["Please confirm your new password!"];

  if (Object.keys(errors).length) {
    throw new ApiError(400, "Please complete the highlighted fields.", errors);
  }

  if (
    typeof new_password !== "string" ||
    typeof confirm_password !== "string" ||
    (hasPassword && typeof old_password !== "string")
  ) {
    throw new ApiError(400, "Please complete the highlighted fields.");
  }

  const newPassword = new_password;
  const confirmPassword = confirm_password;
  const oldPassword = typeof old_password === "string" ? old_password : "";

  if (newPassword.length < 8 || newPassword.length > 16) {
    throw new ApiError(400, "New password is invalid.", {
      new_password: ["Password must be between 8 and 16 characters."],
    });
  }
  if (confirmPassword.length < 8 || confirmPassword.length > 16) {
    throw new ApiError(400, "Password confirmation is invalid.", {
      confirm_password: ["Password must be between 8 and 16 characters."],
    });
  }
  if (newPassword !== confirmPassword) {
    throw new ApiError(400, "Passwords do not match!", {
      confirm_password: ["Passwords do not match."],
    });
  }
  if (hasPassword) {
    if (!(await user.isPasswordCorrect(oldPassword))) {
      throw new ApiError(401, "Invalid current password!", {
        old_password: ["Current password is incorrect."],
      });
    }
    if (await user.isPasswordCorrect(newPassword)) {
      throw new ApiError(
        400,
        "New password cannot match the current password!",
        {
          new_password: ["Choose a password you have not used before."],
        },
      );
    }
  }

  user.password = newPassword;
  await user.save({ validateBeforeSave: false });

  shootEmail({
    to: user.email,
    subject: "Your Password Was Changed Successfully",
    html: passwordChangedTemplate(user),
  }).catch((error: unknown) => {
    console.error(
      "Background: Error sending password change email:",
      error instanceof Error ? error.message : error,
    );
  });

  return res.status(200).json(new ApiRes(200, null, "Password changed!"));
});

const refreshSession = asynchandler(async (req, res) => {
  const cookieRefreshToken = req.cookies?.refreshToken;

  const deviceId = req.headers["x-device-id"];

  if (!deviceId) {
    throw new ApiError(400, "Device ID missing!");
  }

  const decodeToken = jwt.verify(
    cookieRefreshToken,
    getEnv("REFRESH_TOKEN_SECRET"),
  ) as JwtPayload & { _id?: string };

  if (!decodeToken?._id) {
    throw new ApiError(401, "Invalid refresh token payload!");
  }

  const loggedUser = await User.findById(decodeToken._id);

  if (!loggedUser) {
    throw new ApiError(404, "User not found!");
  }

  const session = loggedUser?.sessions?.find(
    (session) => session?.deviceId === deviceId,
  );

  if (!session) {
    throw new ApiError(401, "Session expired!");
  }

  const rememberMe = session.rememberMe;

  const tokens = await generateAccessAndRefreshToken(decodeToken._id, req);

  if (!tokens) {
    throw new ApiError(503, "Couldn't generate access or refresh token!");
  }

  const { accessToken, refreshToken } = tokens;

  const user = await User.findById(decodeToken._id).select(
    "-password -sessions -googleId -otp -otpExpiryDate",
  );

  return res
    .status(200)
    .cookie("accessToken", accessToken, SESSION_COOKIE_OPTIONS)
    .cookie(
      "refreshToken",
      refreshToken,
      rememberMe ? REFRESH_TOKEN_COOKIE_OPTIONS : SESSION_COOKIE_OPTIONS,
    )
    .json(new ApiRes(200, user, "refreshed tokens successfully!"));
});

const forgotPassword = asynchandler(async (req, res) => {
  const { email } = req.body;

  if (typeof email !== "string" || !email.trim()) {
    throw new ApiError(400, "Email is required!", {
      email: ["Email is required!"],
    });
  }
  if (!/^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/.test(email)) {
    throw new ApiError(400, "Enter a valid email address.", {
      email: ["Enter a valid email address."],
    });
  }

  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User not found!", {
      email: ["No account was found with this email address."],
    });
  }

  const otp = Math.floor(100000 + Math.random() * 900000);

  user.otp = otp;
  user.otpExpiryDate = new Date(Date.now() + 10 * 60 * 1000);
  await user.save();

  // Send email in background (don't await)
  shootEmail({
    to: user.email,
    subject: "Reset Password OTP",
    html: resetPasswordOTPTemplate(user, otp),
  }).catch((error: unknown) => {
    console.error(
      "Background: Error sending OTP email:",
      error instanceof Error ? error.message : error,
    );
  });

  return res.status(200).json(new ApiRes(200, null, "OTP sent to your email!"));
});

const verifyOTP = asynchandler(async (req, res) => {
  const { email, otp } = req.body;

  const fieldErrors: Record<string, string[]> = {};
  if (typeof email !== "string" || !email.trim())
    fieldErrors.email = ["Email is required!"];

  if (typeof otp !== "string" && typeof otp !== "number")
    fieldErrors.otp = ["Verification code is required!"];
  else if (!String(otp)) {
    fieldErrors.otp = ["Verification code is required!"];
  } else if (!/^\d{6}$/.test(String(otp)))
    fieldErrors.otp = ["Enter the 6-digit verification code."];

  if (Object.keys(fieldErrors).length) {
    throw new ApiError(
      400,
      "Please correct the highlighted fields.",
      fieldErrors,
    );
  }

  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User not found!", {
      email: ["No account was found with this email address."],
    });
  }

  if (
    user.otp !== Number(otp) ||
    !user.otpExpiryDate ||
    user.otpExpiryDate.getTime() < Date.now()
  ) {
    throw new ApiError(400, "Invalid or expired verification code.", {
      otp: ["The verification code is invalid or expired."],
    });
  }

  return res.status(200).json(new ApiRes(200, null, "OTP verified!"));
});

const resetPassword = asynchandler(async (req, res) => {
  const { email, new_password, confirm_password } = req.body;

  if (typeof email !== "string" || !email.trim()) {
    throw new ApiError(400, "Email is required!", {
      email: ["Email is required!"],
    });
  }

  if (!/^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/.test(email)) {
    throw new ApiError(400, "Enter a valid email address.", {
      email: ["Enter a valid email address."],
    });
  }

  if (
    typeof new_password !== "string" ||
    !new_password ||
    typeof confirm_password !== "string" ||
    !confirm_password
  ) {
    const errors: Record<string, string[]> = {};
    if (typeof new_password !== "string" || !new_password)
      errors.new_password = ["New password is required!"];
    if (typeof confirm_password !== "string" || !confirm_password)
      errors.confirm_password = ["Please confirm your new password!"];
    throw new ApiError(400, "Please complete the highlighted fields.", errors);
  }

  if (new_password.length < 8 || new_password.length > 16) {
    throw new ApiError(400, "New password is invalid.", {
      new_password: ["Password must be between 8 and 16 characters."],
    });
  }

  if (confirm_password.length < 8 || confirm_password.length > 16) {
    throw new ApiError(400, "Password confirmation is invalid.", {
      confirm_password: ["Password must be between 8 and 16 characters."],
    });
  }

  if (new_password !== confirm_password) {
    throw new ApiError(400, "Passwords do not match!", {
      confirm_password: ["Passwords do not match."],
    });
  }

  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User not found!", {
      email: ["No account was found with this email address."],
    });
  }

  const isPasswordCorrect = await user.isPasswordCorrect(new_password);

  if (isPasswordCorrect) {
    throw new ApiError(409, "New password cannot be same as old password!", {
      new_password: ["Choose a password you have not used before."],
    });
  }

  user.password = new_password;
  await user.save({ validateBeforeSave: false });

  // Send email in background (don't await)
  shootEmail({
    to: user.email,
    subject: "Your Password Was Changed Successfully 🔐",
    html: passwordChangedTemplate(user),
  }).catch((error: unknown) => {
    console.error(
      "Background: Error sending password reset email:",
      error instanceof Error ? error.message : error,
    );
  });

  return res.status(200).json(new ApiRes(200, null, "Password changed!"));
});

export {
  healthCheck,
  refreshSession,
  googleAuth,
  registerUser,
  loginUser,
  logoutUser,
  checkPassword,
  getUserSessions,
  removeSession,
  changePassword,
  forgotPassword,
  verifyOTP,
  resetPassword,
};
