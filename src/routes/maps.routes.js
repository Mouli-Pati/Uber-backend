import { Router } from "express";
import { query } from "express-validator";

import { authUser, authUserOrCaptain } from "../middlewares/auth.middleware.js";

import {
  getCoordinates,
  getDistanceTime,
  getAutoCompleteSuggestions,
} from "../controllers/map.controller.js";

const router = Router();

// Get coordinates
router.get(
  "/get-coordinates",
  [
    query("address")
      .isString()
      .isLength({ min: 3 })
      .withMessage("Address must be at least 3 characters long"),
  ],
  authUserOrCaptain,
  getCoordinates
);

// Get distance and time
router.get(
  "/get-distance-time",
  [
    query("origin")
      .isString()
      .isLength({ min: 3 })
      .withMessage("Origin must be at least 3 characters long"),

    query("destination")
      .isString()
      .isLength({ min: 3 })
      .withMessage("Destination must be at least 3 characters long"),
  ],
  authUser,
  getDistanceTime
);

// Get autocomplete suggestions
router.get(
  "/get-suggestions",
  [
    query("input")
      .isString()
      .isLength({ min: 3 })
      .withMessage("Input must be at least 3 characters long"),
  ],
  authUser,
  getAutoCompleteSuggestions
);

export default router;
