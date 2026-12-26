import { validationResult } from "express-validator";

import {
  createRide as createRideService,
  getFare as getFareService,
  confirmRide as confirmRideService,
  startRide as startRideService,
  endRide as endRideService,
  cancelRideByUser as cancelRideByUserService,
  cancelRideByCaptain as cancelRideByCaptainService,
  getCaptainCurrentRide as getCaptainCurrentRideService,
  getUserCurrentRide as getUserCurrentRideService,
} from "../services/ride.service.js";

import { sendMessageToSocketId } from "../socket.js";
import { Ride } from "../models/ride.model.js";
import { Captain } from "../models/captain.model.js";

// Create a new ride
export const createRide = async (req, res, next) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        errors: errors.array(),
      });
    }

    const { pickup, destination, vehicleType } = req.body;

    const ride = await createRideService({
      user: req.user._id,
      pickup,
      destination,
      vehicleType,
    });

    const rideWithUser = await Ride.findById(ride._id).populate("user");
    const ridePayload = rideWithUser.toObject();
    ridePayload.status = rideWithUser.status || "pending";
    delete ridePayload.otp;

    const captainsToNotify = await Captain.find({
      socketId: { $exists: true, $nin: [null, ""] },
    });

    captainsToNotify.forEach((captain) => {
      if (!captain.socketId) return;

      sendMessageToSocketId(captain.socketId, {
        event: "new-ride",
        data: ridePayload,
      });
    });

    const createdRide = ride.toObject();
    delete createdRide.otp;

    return res.status(201).json(createdRide);
  } catch (error) {
    console.error("Error creating ride:", error.message);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// Get ride fare
export const getFare = async (req, res, next) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        errors: errors.array(),
      });
    }

    const { pickup, destination } = req.query;

    const fare = await getFareService(pickup, destination);

    return res.status(200).json(fare);
  } catch (error) {
    console.error("Error getting fare:", error.message);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// Confirm ride
export const confirmRide = async (req, res, next) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        errors: errors.array(),
      });
    }

    const { rideId } = req.body;

    const ride = await confirmRideService({
      rideId,
      captain: req.captain,
    });

    const ridePayload = ride.toObject({ getters: true });
    ridePayload.otp = ride.otp;
    ridePayload.status = ride.status || "accepted";

    sendMessageToSocketId(ride.user.socketId, {
      event: "ride-confirmed",
      data: ridePayload,
    });

    return res.status(200).json(ridePayload);
  } catch (error) {
    console.error("Error confirming ride:", error.message);

    const statusCode =
      error.message?.includes("not found") ||
      error.message?.includes("required")
        ? 400
        : 500;

    return res.status(statusCode).json({
      message: error.message,
    });
  }
};

// Start ride
export const startRide = async (req, res, next) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        errors: errors.array(),
      });
    }

    const { rideId, otp } = req.query;

    const ride = await startRideService({
      rideId,
      otp,
      captain: req.captain,
    });

    const ridePayload = ride.toObject({ getters: true });

    sendMessageToSocketId(ride.user.socketId, {
      event: "ride-started",
      data: ridePayload,
    });

    return res.status(200).json(ridePayload);
  } catch (error) {
    console.error("Error starting ride:", error.message);

    const statusCode =
      error.message?.includes("Invalid") ||
      error.message?.includes("not found") ||
      error.message?.includes("not accepted")
        ? 400
        : 500;

    return res.status(statusCode).json({
      message: error.message,
    });
  }
};

async function notifyRideCancelled(ride) {
  if (ride?.user?.socketId) {
    sendMessageToSocketId(ride.user.socketId, {
      event: "ride-cancelled",
      data: ride,
    });
  }
  if (ride?.captain?.socketId) {
    sendMessageToSocketId(ride.captain.socketId, {
      event: "ride-cancelled",
      data: ride,
    });
    return;
  }

  const captains = await Captain.find({
    socketId: { $exists: true, $nin: [null, ""] },
  });

  captains.forEach((captain) => {
    sendMessageToSocketId(captain.socketId, {
      event: "ride-cancelled",
      data: ride,
    });
  });
}

function serializeRide(ride, { includeOtp = false } = {}) {
  if (!ride) return null;
  const payload = ride.toObject({ getters: true });
  if (includeOtp) {
    payload.otp = ride.otp;
  } else {
    delete payload.otp;
  }
  return payload;
}

export const getCaptainCurrentRide = async (req, res) => {
  try {
    const ride = await getCaptainCurrentRideService(req.captain);
    return res.status(200).json({
      ride: serializeRide(ride),
    });
  } catch (error) {
    console.error("Error fetching captain ride:", error.message);
    return res.status(500).json({ message: error.message });
  }
};

export const getUserCurrentRide = async (req, res) => {
  try {
    const ride = await getUserCurrentRideService(req.user);
    const includeOtp = ["accepted", "ongoing"].includes(ride?.status);
    return res.status(200).json({
      ride: serializeRide(ride, { includeOtp }),
    });
  } catch (error) {
    console.error("Error fetching user ride:", error.message);
    return res.status(500).json({ message: error.message });
  }
};

// Rider cancels ride
export const cancelRideUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { rideId } = req.body;
    const ride = await cancelRideByUserService({
      rideId,
      user: req.user,
    });

    await notifyRideCancelled(ride);

    return res.status(200).json(ride);
  } catch (error) {
    console.error("Error cancelling ride (user):", error.message);
    const statusCode =
      error.message?.includes("not found") ||
      error.message?.includes("cannot be cancelled")
        ? 400
        : 500;
    return res.status(statusCode).json({ message: error.message });
  }
};

// Captain cancels accepted ride (before start)
export const cancelRideCaptain = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { rideId } = req.body;
    const ride = await cancelRideByCaptainService({
      rideId,
      captain: req.captain,
    });

    await notifyRideCancelled(ride);

    return res.status(200).json(ride);
  } catch (error) {
    console.error("Error cancelling ride (captain):", error.message);
    const statusCode =
      error.message?.includes("not found") ||
      error.message?.includes("not assigned")
        ? 400
        : 500;
    return res.status(statusCode).json({ message: error.message });
  }
};

// End ride
export const endRide = async (req, res, next) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        errors: errors.array(),
      });
    }

    const { rideId } = req.body;

    const ride = await endRideService({
      rideId,
      captain: req.captain,
    });

    sendMessageToSocketId(ride.user.socketId, {
      event: "ride-ended",
      data: ride,
    });

    return res.status(200).json(ride);
  } catch (error) {
    console.error("Error ending ride:", error.message);

    return res.status(500).json({
      message: error.message,
    });
  }
};
