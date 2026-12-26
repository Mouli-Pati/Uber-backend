import { User } from "../models/user.model.js";
import { Captain } from "../models/captain.model.js";
import { createUser } from "../services/user.service.js";
import { validationResult } from "express-validator";
import { BlacklistToken } from "../models/blacklistToken.model.js";

export async function registerUser(req, res, next) {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { fullname, email, password } = req.body;

    const isUserAlready = await User.findOne({ email });

    if (isUserAlready) {
      return res.status(400).json({ message: "User already exist" });
    }

    const hashedPassword = await User.hashPassword(password);

    const user = await createUser({
      firstname: fullname.firstname,
      lastname: fullname.lastname || undefined,
      email,
      password: hashedPassword,
    });

    const token = user.generateAuthToken();

    return res.status(201).json({
      token,
      user: {
        _id: user._id,
        email: user.email,
        fullname: user.fullname,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }

    console.error("Register user error:", error);
    return res.status(500).json({ message: "Unable to create user" });
  }
}


export async function loginUser(req, res, next) {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
      "+password",
    );

    if (!user) {
      const captain = await Captain.findOne({
        email: email.trim().toLowerCase(),
      });

      if (captain) {
        return res.status(401).json({
          message: "This email is registered as a captain. Sign in as Captain.",
        });
      }

      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = user.generateAuthToken();

    res.cookie("token", token);

    return res.status(200).json({
      token,
      user: {
        _id: user._id,
        email: user.email,
        fullname: user.fullname,
      },
    });
  } catch (error) {
    console.error("Login user error:", error);
    return res.status(500).json({ message: "Unable to login" });
  }
}

export async function getUserProfile(req, res, next) {
    res.status(200).json(req.user);
}

export async function logoutUser(req, res, next) {
  res.clearCookie("token");

  const token = req.cookies?.token || req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  await BlacklistToken.create({ token });

  return res.status(200).json({ message: "Logged out" });
}