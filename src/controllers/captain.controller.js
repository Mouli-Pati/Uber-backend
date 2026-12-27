import { Captain } from "../models/captain.model.js";
import { User } from "../models/user.model.js";
import { validationResult } from "express-validator";
import { BlacklistToken } from "../models/blacklistToken.model.js";
import { createCaptain } from "../services/captain.service.js";

export async function registerCaptain(req, res, next) {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { fullname,profileImage, email, password, vehicle } = req.body;

    const isCaptainAlreadyExist = await Captain.findOne({
      email: email.trim().toLowerCase(),
    });

    if (isCaptainAlreadyExist) {
      return res.status(400).json({ message: "Captain already exist" });
    }

    const hashedPassword = await Captain.hashPassword(password);

    const captain = await createCaptain({
      firstname: fullname.firstname,
      lastname: fullname.lastname || undefined,
      profileImage: profileImage|| "",
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      color: vehicle.color,
      plate: vehicle.plate,
      capacity: vehicle.capacity,
      vehicleType: vehicle.vehicleType,
    });

    const token = captain.generateAuthToken();

    return res.status(201).json({
      token,
      captain: {
        _id: captain._id,
        email: captain.email,
        fullname: captain.fullname,
        profileImage: captain.profileImage,
        vehicle: captain.vehicle,
        status: captain.status,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }

    console.error("Register captain error:", error);
    return res.status(500).json({ message: "Unable to create captain" });
  }
}

export async function loginCaptain(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;
    const captain = await Captain.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!captain) {
      const user = await User.findOne({ email: email.trim().toLowerCase() });

      if (user) {
        return res.status(401).json({
          message: "This email is registered as a rider. Sign in as User.",
        });
      }

      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await captain.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = captain.generateAuthToken();

    res.cookie("token", token);

    return res.status(200).json({
      token,
      captain: {
        _id: captain._id,
        email: captain.email,
        fullname: captain.fullname,
        profileImage: captain.profileImage,
        vehicle: captain.vehicle,
        status: captain.status,
      },
    });
  } catch (error) {
    console.error("Login captain error:", error);
    return res.status(500).json({ message: "Unable to login" });
  }
}

export async function getCaptainProfile(req, res, next) {
    res.status(200).json({ captain: req.captain });
}

export async function logoutCaptain(req, res, next) {
    const token = req.cookies?.token || req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    await BlacklistToken.create({ token });

    res.clearCookie("token");

    return res.status(200).json({ message: "Logout successfully" });
}