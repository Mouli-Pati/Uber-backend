import { Server } from "socket.io";

import { User } from "./models/user.model.js";
import { Captain } from "./models/captain.model.js";

let io;

// Initialize Socket.IO
export const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log(`Client connected: ${socket.id}`);

    // Join user or captain
    socket.on("join", async (data) => {
      try {
        const { userId, userType } = data;

        if (userType === "user") {
          await User.findByIdAndUpdate(userId, {
            socketId: socket.id,
          });
        } else if (userType === "captain") {
          await Captain.findByIdAndUpdate(userId, {
            socketId: socket.id,
          });
        } else {
          socket.emit("error", {
            message: "Invalid user type",
          });
        }
      } catch (error) {
        console.error("Socket join error:", error.message);

        socket.emit("error", {
          message: "Unable to join socket",
        });
      }
    });

    // Update captain location
    socket.on("update-location-captain", async (data) => {
      try {
        const { userId, location } = data;

        if (
          !location ||
          typeof location.ltd !== "number" ||
          typeof location.lng !== "number"
        ) {
          return socket.emit("error", {
            message: "Invalid location data",
          });
        }

        await Captain.findByIdAndUpdate(userId, {
          location: {
            ltd: location.ltd,
            lng: location.lng,
          },
        });
      } catch (error) {
        console.error("Location update error:", error.message);

        socket.emit("error", {
          message: "Unable to update captain location",
        });
      }
    });

    // Disconnect
    socket.on("disconnect", () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

// Send message to a particular socket ID
export const sendMessageToSocketId = (socketId, messageObject) => {
  console.log(messageObject);

  if (io) {
    io.to(socketId).emit(messageObject.event, messageObject.data);
  } else {
    console.log("Socket.IO not initialized.");
  }
};
