import { Ride } from "../models/ride.model.js";
import { getDistanceTime } from "./maps.service.js";
import bcrypt from "bcrypt";
import crypto from "crypto";

// Calculate ride fare
export const getFare = async (pickup, destination) => {
  if (!pickup || !destination) {
    throw new Error("Pickup and destination are required");
  }

  const distanceTime = await getDistanceTime(pickup, destination);

  const baseFare = {
    auto: 30,
    car: 50,
    moto: 20,
  };

  const perKmRate = {
    auto: 10,
    car: 15,
    moto: 8,
  };

  const perMinuteRate = {
    auto: 2,
    car: 3,
    moto: 1.5,
  };

  const distanceInKm = distanceTime.distance.value / 1000;
  const durationInMinutes = distanceTime.duration.value / 60;

  const fare = {
    auto: Math.round(
      baseFare.auto +
        distanceInKm * perKmRate.auto +
        durationInMinutes * perMinuteRate.auto
    ),

    car: Math.round(
      baseFare.car +
        distanceInKm * perKmRate.car +
        durationInMinutes * perMinuteRate.car
    ),

    moto: Math.round(
      baseFare.moto +
        distanceInKm * perKmRate.moto +
        durationInMinutes * perMinuteRate.moto
    ),
  };

  return fare;
};

// Generate OTP
const getOtp = (num) => {
  return crypto.randomInt(Math.pow(10, num - 1), Math.pow(10, num)).toString();
};

// Create a new ride
export const createRide = async ({
  user,
  pickup,
  destination,
  vehicleType,
}) => {
  if (!user || !pickup || !destination || !vehicleType) {
    throw new Error("All fields are required");
  }

  const fare = await getFare(pickup, destination);

  const ride = await Ride.create({
    user,
    pickup,
    destination,
    otp: getOtp(6),
    fare: fare[vehicleType],
  });

  return ride;
};

// Confirm ride
export const confirmRide = async ({ rideId, captain }) => {
  if (!rideId || !captain) {
    throw new Error("Ride ID and captain are required");
  }

  const ride = await Ride.findOneAndUpdate(
    {
      _id: rideId,
      status: "pending",
    },
    {
      status: "accepted",
      captain: captain._id,
    },
    {
      new: true,
    }
  )
    .populate("user")
    .populate("captain")
    .select("+otp");

  if (!ride) {
    throw new Error("Ride not found or already accepted");
  }

  return ride;
};

// Start ride
export const startRide = async ({ rideId, otp, captain }) => {
  if (!rideId || !otp || !captain) {
    throw new Error("Ride ID, OTP and captain are required");
  }

  const ride = await Ride.findOne({
    _id: rideId,
    captain: captain._id,
  })
    .populate("user")
    .populate("captain")
    .select("+otp");

  if (!ride) {
    throw new Error("Ride not found");
  }

  if (ride.status !== "accepted") {
    throw new Error("Ride not accepted");
  }

  if (ride.otp !== otp) {
    throw new Error("Invalid OTP");
  }

  ride.status = "ongoing";
  await ride.save();

  return ride;
};

// End ride
export const endRide = async ({ rideId, captain }) => {
  if (!rideId || !captain) {
    throw new Error("Ride ID and captain are required");
  }

  const ride = await Ride.findOne({
    _id: rideId,
    captain: captain._id,
  })
    .populate("user")
    .populate("captain");

  if (!ride) {
    throw new Error("Ride not found");
  }

  if (ride.status !== "ongoing") {
    throw new Error("Ride not ongoing");
  }

  ride.status = "completed";
  await ride.save();

  return ride;
};

// Rider cancels before / during pickup wait
export const cancelRideByUser = async ({ rideId, user }) => {
  if (!rideId || !user?._id) {
    throw new Error("Ride ID and user are required");
  }

  const ride = await Ride.findOne({ _id: rideId, user: user._id })
    .populate("user")
    .populate("captain");

  if (!ride) {
    throw new Error("Ride not found");
  }

  if (!["pending", "accepted"].includes(ride.status)) {
    throw new Error("Ride cannot be cancelled");
  }

  ride.status = "cancelled";
  await ride.save();

  return ride;
};

// Captain backs out after accepting (before trip starts)
export const cancelRideByCaptain = async ({ rideId, captain }) => {
  if (!rideId || !captain?._id) {
    throw new Error("Ride ID and captain are required");
  }

  const ride = await Ride.findOne({
    _id: rideId,
    captain: captain._id,
    status: "accepted",
  })
    .populate("user")
    .populate("captain");

  if (!ride) {
    throw new Error("Ride not found or not assigned to you");
  }

  ride.status = "cancelled";
  await ride.save();

  return ride;
};

export const getCaptainCurrentRide = async (captain) => {
  if (!captain?._id) {
    throw new Error("Captain is required");
  }

  const acceptedRide = await Ride.findOne({
    captain: captain._id,
    status: "accepted",
  })
    .populate("user")
    .populate("captain")
    .select("+otp")
    .sort({ updatedAt: -1 });

  if (acceptedRide) {
    return acceptedRide;
  }

  const recentCutoff = new Date(Date.now() - 30 * 60 * 1000);

  return Ride.findOne({
    status: "pending",
    createdAt: { $gte: recentCutoff },
  })
    .populate("user")
    .sort({ createdAt: -1 });
};

export const getUserCurrentRide = async (user) => {
  if (!user?._id) {
    throw new Error("User is required");
  }

  return Ride.findOne({
    user: user._id,
    status: { $in: ["pending", "accepted", "ongoing"] },
  })
    .populate("user")
    .populate("captain")
    .select("+otp")
    .sort({ createdAt: -1 });
};
