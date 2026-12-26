import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import userRouter from "./src/routes/user.routes.js";
import captainRouter from "./src/routes/captain.routes.js";
import mapRouter from "./src/routes/maps.routes.js";
import rideRouter from "./src/routes/ride.routes.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(cookieParser());

app.use("/users", userRouter);
app.use("/captains", captainRouter);

// Map routes
app.use("/maps", mapRouter);

app.use("/rides", rideRouter);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

export { app };
