import { validationResult } from "express-validator";

import {
  getAddressCoordinate,
  getDistanceTime as fetchDistanceTime,
  getAutoCompleteSuggestions as fetchSuggestions,
} from "../services/maps.service.js";

// Get coordinates
export const getCoordinates = async (req, res, next) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        errors: errors.array(),
      });
    }

    const { address } = req.query;

    const coordinates = await getAddressCoordinate(address);

    return res.status(200).json({
      message: "Coordinates fetched successfully",
      coordinates,
    });
  } catch (error) {
    console.error("Error fetching coordinates:", error.message);

    return res.status(500).json({
      message: "Unable to fetch coordinates",
    });
  }
};

// Get distance and time
export const getDistanceTime = async (req, res, next) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        errors: errors.array(),
      });
    }

    const { origin, destination } = req.query;

    const distanceTime = await fetchDistanceTime(origin, destination);

    return res.status(200).json({
      message: "Distance and time fetched successfully",
      distanceTime,
    });
  } catch (error) {
    console.error("Error fetching distance and time:", error.message);

    return res.status(500).json({
      message: "Unable to fetch distance and time",
    });
  }
};

// Get autocomplete suggestions
export const getAutoCompleteSuggestions = async (req, res, next) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        errors: errors.array(),
      });
    }

    const { input } = req.query;

    const suggestions = await fetchSuggestions(input);

    return res.status(200).json({
      message: "Suggestions fetched successfully",
      suggestions,
    });
  } catch (error) {
    console.error("Error fetching suggestions:", error.message);

    return res.status(500).json({
      message: "Unable to fetch suggestions",
    });
  }
};
