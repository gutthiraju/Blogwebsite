const express = require('express')
const router = express.Router()
const User = require('../models/User')
const bcrypt = require('bcrypt')
const Post = require('../models/Post')
const Comment = require('../models/Comments')
const verifyToken = require('../verifyToken')

// Update user
router.put("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Update username and email
    if (req.body.username) user.username = req.body.username;
    if (req.body.email) user.email = req.body.email;

    // Update password with hashing
    if (req.body.password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(req.body.password, salt);
    }

    const updatedUser = await user.save();
    res.status(200).json({
      message: "User updated successfully",
      user: {
        _id: updatedUser._id,
        username: updatedUser.username,
        email: updatedUser.email
      }
    });

  } catch (err) {
    console.error(err); // <-- Check this in backend console
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Delete user
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    if (req.user.id !== req.params.id) {
      return res.status(403).json("You can delete only your account");
    }

    await User.findByIdAndDelete(req.params.id);
    await Post.deleteMany({ userId: req.params.id });
    await Comment.deleteMany({ userId: req.params.id });

    res.status(200).json("User deleted successfully");

  } catch (err) {
    res.status(500).json(err);
  }
});

// Get user
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json("User not found");

    const { password, ...info } = user._doc;
    res.status(200).json(info);

  } catch (err) {
    res.status(500).json(err);
  }
});

module.exports = router;