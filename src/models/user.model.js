import mongoose, { Schema } from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

const userSchema = new Schema(
  {
    fullname: {
      firstname: {
        type: String,
        required: true,
        minlength: [3, "First name must be at least 3 characters long"],
      },
      lastname: {
        type: String,
        validate: {
          validator(value) {
            return !value || value.length >= 3;
          },
          message: "Last name must be at least 3 characters long",
        },
      },
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: [5, "Email must be at least 5 characters long"],
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      select: false,
    },

    socketId: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Hash a new password once. Saving a token should leave the existing hash alone.
userSchema.methods.comparePassword = async function (password) {
  return await bcrypt.compare(password, this.password);
};

userSchema.statics.hashPassword = async function (password) {
  return await bcrypt.hash(password, 10);
};

userSchema.methods.generateAuthToken = function () {
  const token = jwt.sign({ _id: this._id }, process.env.JWT_SECRET, {
    expiresIn: "24h",
  });
  return token;
};
export const User = mongoose.model("User", userSchema);
