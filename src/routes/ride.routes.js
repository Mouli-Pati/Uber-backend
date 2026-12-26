import { Router } from "express";
import { body, query } from "express-validator";

import {
  createRide,
  getFare,
  confirmRide,
  startRide,
  endRide,
  cancelRideUser,
  cancelRideCaptain,
  getCaptainCurrentRide,
  getUserCurrentRide,
} from "../controllers/ride.controller.js";

import { authUser, authCaptain } from "../middlewares/auth.middleware.js";

const router = Router();

// Create a new ride
router.post(
  "/create",
  authUser,
  [
    body("pickup")
      .isString()
      .isLength({ min: 3 })
      .withMessage("Invalid pickup address"),

    body("destination")
      .isString()
      .isLength({ min: 3 })
      .withMessage("Invalid destination address"),

    body("vehicleType")
      .isString()
      .isIn(["auto", "car", "moto"])
      .withMessage("Invalid vehicle type"),
  ],
  createRide
);

// Get ride fare
router.get(
  "/get-fare",
  authUser,
  [
    query("pickup")
      .isString()
      .isLength({ min: 3 })
      .withMessage("Invalid pickup address"),

    query("destination")
      .isString()
      .isLength({ min: 3 })
      .withMessage("Invalid destination address"),
  ],
  getFare
);

// Current ride for rider (restore UI after refresh)
router.get("/user-current", authUser, getUserCurrentRide);

// Current / pending ride for captain
router.get("/captain-current", authCaptain, getCaptainCurrentRide);

// Confirm ride (Captain)
router.post(
  "/confirm",
  authCaptain,
  [body("rideId").isMongoId().withMessage("Invalid ride id")],
  confirmRide
);

// Start ride (Captain)
router.get(
  "/start-ride",
  authCaptain,
  [
    query("rideId").isMongoId().withMessage("Invalid ride id"),

    query("otp")
      .isString()
      .isLength({ min: 6, max: 6 })
      .withMessage("Invalid OTP"),
  ],
  startRide
);

// End ride (Captain)
router.post(
  "/end-ride",
  authCaptain,
  [body("rideId").isMongoId().withMessage("Invalid ride id")],
  endRide
);

// Cancel ride (Rider)
router.post(
  "/cancel-user",
  authUser,
  [body("rideId").isMongoId().withMessage("Invalid ride id")],
  cancelRideUser
);

// Cancel ride (Captain, after accept)
router.post(
  "/cancel-captain",
  authCaptain,
  [body("rideId").isMongoId().withMessage("Invalid ride id")],
  cancelRideCaptain
);

export default router;
