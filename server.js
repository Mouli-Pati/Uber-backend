import http from "http";
import { app } from "./app.js";
import connectDB from "./src/db/db.js";
import { initializeSocket } from "./src/socket.js";

const PORT = process.env.PORT || 3000;

const server = http.createServer(app);

connectDB()
  .then(() => {
    initializeSocket(server);
    server.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Could not start the server:", error.message);
  });