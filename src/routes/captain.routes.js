import { Router } from "express";
import { body } from "express-validator";

import {
  registerCaptain,
  loginCaptain,
  getCaptainProfile,
  logoutCaptain,
} from "../controllers/captain.controller.js";

import { authCaptain } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/upload.middleware.js";

const router = Router();

// Convert dotted FormData fields into nested objects
const parseCaptainFormData = (req, res, next) => {
  req.body.fullname = {
    firstname: req.body["fullname.firstname"],
    lastname: req.body["fullname.lastname"],
  };

  req.body.vehicle = {
    color: req.body["vehicle.color"],
    plate: req.body["vehicle.plate"],
    capacity: req.body["vehicle.capacity"],
    vehicleType: req.body["vehicle.vehicleType"],
  };

  next();
};

router.post(
  "/register",
  upload.single("profileImage"),
  parseCaptainFormData,
  [
    body("email").isEmail().withMessage("Invalid Email"),

    body("fullname.firstname")
      .isLength({ min: 3 })
      .withMessage("First name must be at least 3 characters long"),

    body("fullname.lastname")
      .optional({ values: "falsy" })
      .isLength({ min: 3 })
      .withMessage("Last name must be at least 3 characters long"),

    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters long"),

    body("vehicle.color")
      .isLength({ min: 3 })
      .withMessage("Color must be at least 3 characters long"),

    body("vehicle.plate")
      .isLength({ min: 3 })
      .withMessage("Plate must be at least 3 characters long"),

    body("vehicle.capacity")
      .isInt({ min: 1 })
      .withMessage("Capacity must be at least 1"),

    body("vehicle.vehicleType")
      .isIn(["car", "moto", "auto"])
      .withMessage("Invalid vehicle type"),
  ],
  registerCaptain
);

router.post(
  "/login",
  [
    body("email").isEmail().withMessage("Invalid Email"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters long"),
  ],
  loginCaptain
);

router.get("/profile", authCaptain, getCaptainProfile);

router.get("/logout", authCaptain, logoutCaptain);

export default router;
