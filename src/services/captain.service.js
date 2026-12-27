import {Captain} from "../models/captain.model.js"
export const createCaptain = async ({
  firstname,
  lastname,
  profileImage,
  email,
  password,
  color,
  plate,
  capacity,
  vehicleType,
}) => {
  if (
    !firstname ||
    !email ||
    !password ||
    !color ||
    !plate ||
    !capacity ||
    !vehicleType
  ) {
    throw new Error("All fields are required");
  }
  const captain = await Captain.create({
    fullname: {
      firstname,
      ...(lastname ? { lastname } : {}),
    },
    profileImage: profileImage || "",
    email,
    password,
    vehicle: {
      color,
      plate,
      capacity: Number(capacity),
      vehicleType,
    },
  });

  return captain;
};
