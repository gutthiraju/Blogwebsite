const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({ username, email, password: hashedPassword });
    const savedUser = await newUser.save();
    res.status(201).json(savedUser);
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Login
router.post("/login", async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) return res.status(404).json("User not found!");

    const match = await bcrypt.compare(req.body.password, user.password);
    if (!match) return res.status(401).json("Wrong password");

    const token = jwt.sign(
      { id: user._id, username: user.username, email: user.email },
      process.env.SECRET,
      { expiresIn: "3d" }
    );

    const { password, ...info } = user._doc;
    res
      .cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      })
      .status(200)
      .json(info);
  } catch (err) {
    res.status(500).json(err);
  }
});

// Logout
router.get("/logout", async (req, res) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    }).status(200).send("User logged out successfully");
  } catch (err) {
    res.status(500).json(err);
  }
});

// Refetch user
router.get("/refetch", async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.status(401).json("No token found");

    jwt.verify(token, process.env.SECRET, async (err, decoded) => {
      if (err) return res.status(403).json("Token is invalid");
      const user = await User.findById(decoded.id).select("-password");
      res.status(200).json(user);
    });
  } catch (err) {
    res.status(500).json(err);
  }
});

module.exports = router;