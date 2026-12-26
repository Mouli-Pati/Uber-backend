import axios from "axios";
import { Captain } from "../models/captain.model.js";

const OSM_USER_AGENT =
  process.env.OSM_USER_AGENT || "uber-clone/1.0 (local-dev)";
const SEARCH_BIAS_LAT = parseFloat(process.env.OSM_SEARCH_BIAS_LAT) || 20.59;
const SEARCH_BIAS_LON = parseFloat(process.env.OSM_SEARCH_BIAS_LON) || 78.96;

const osmHeaders = {
  "User-Agent": OSM_USER_AGENT,
};

const geocodeAddress = async (address) => {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1&countrycodes=in`;

  const response = await axios.get(url, { headers: osmHeaders });

  if (!response.data?.length) {
    throw new Error("Unable to fetch coordinates");
  }

  const { lat, lon } = response.data[0];

  return {
    ltd: parseFloat(lat),
    lng: parseFloat(lon),
  };
};

const formatPhotonLabel = (properties) => {
  const parts = [
    properties.name,
    properties.street,
    properties.city,
    properties.state,
    properties.country,
  ].filter(Boolean);

  return [...new Set(parts)].join(", ");
};

// 1. Get Address Coordinates
export const getAddressCoordinate = async (address) => {
  try {
    return await geocodeAddress(address);
  } catch (error) {
    console.error(error);
    throw error;
  }
};

// 2. Get Distance and Time
export const getDistanceTime = async (origin, destination) => {
  if (!origin || !destination) {
    throw new Error("Origin and destination are required");
  }

  try {
    const originCoords = await geocodeAddress(origin);
    const destCoords = await geocodeAddress(destination);

    const coords = `${originCoords.lng},${originCoords.ltd};${destCoords.lng},${destCoords.ltd}`;
    const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=false`;

    const response = await axios.get(url, { headers: osmHeaders });

    if (response.data.code !== "Ok" || !response.data.routes?.length) {
      throw new Error("No routes found");
    }

    const route = response.data.routes[0];
    const distanceKm = route.distance / 1000;
    const durationMin = Math.round(route.duration / 60);

    return {
      distance: {
        value: route.distance,
        text: `${distanceKm.toFixed(1)} km`,
      },
      duration: {
        value: route.duration,
        text: `${durationMin} mins`,
      },
    };
  } catch (error) {
    console.error(error);
    throw error;
  }
};

// 3. Get AutoComplete Suggestions
export const getAutoCompleteSuggestions = async (input) => {
  if (!input) {
    throw new Error("Query is required");
  }

  const indiaBbox = "68.17,6.55,97.40,35.67";
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(input)}&limit=5&lat=${SEARCH_BIAS_LAT}&lon=${SEARCH_BIAS_LON}&bbox=${indiaBbox}`;

  try {
    const response = await axios.get(url, { headers: osmHeaders });

    const features = response.data?.features ?? [];

    return features
      .map((feature) => formatPhotonLabel(feature.properties))
      .filter((value) => value);
  } catch (error) {
    console.error(error);
    throw error;
  }
};

// 4. Get Captains Within Radius
export const getCaptainsInTheRadius = async (ltd, lng, radius) => {
  const captains = await Captain.find({
    location: {
      $geoWithin: {
        $centerSphere: [[lng, ltd], radius / 6371],
      },
    },
  });

  return captains;
};