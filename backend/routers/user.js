const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcryptjs'); // Use bcryptjs to match your auth.js
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const verifyToken = require('../verifyToken');

// ============================
// UPDATE USER
// ============================
router.put("/:id", verifyToken, async (req, res) => {
  try {
    // ✅ FIX: String conversion for safe ID comparison
    if (req.user.id.toString() !== req.params.id.toString()) {
      return res.status(403).json({ message: "You can update only your own account!" });
    }

    // Find the user
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Update individual fields if they exist in request
    if (req.body.username) user.username = req.body.username;
    if (req.body.email) user.email = req.body.email;

    // Update password (re-hash it)
    if (req.body.password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(req.body.password, salt);
    }

    const updatedUser = await user.save();

    // Send back the updated user (minus password)
    res.status(200).json({
      message: "User updated successfully",
      user: {
        _id: updatedUser._id,
        username: updatedUser.username,
        email: updatedUser.email
      }
    });
  } catch (err) {
    console.error("Update user error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// ============================
// DELETE USER
// ============================
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    // ✅ FIX: String conversion for safe ID comparison
    if (req.user.id.toString() !== req.params.id.toString()) {
      return res.status(403).json({ message: "You can delete only your own account!" });
    }

    // 1. Delete the user
    await User.findByIdAndDelete(req.params.id);
    
    // 2. Cascade Delete: Remove all posts and comments by this user
    await Post.deleteMany({ userId: req.params.id });
    await Comment.deleteMany({ userId: req.params.id });

    // 3. Clear cookies on the way out
    res.clearCookie("token", { sameSite: "none", secure: true })
       .status(200)
       .json({ message: "User and all associated content deleted successfully" });

  } catch (err) {
    console.error("Delete user error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// ============================
// GET USER INFO (Public Profile)
// ============================
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Destructure to remove password from the response
    const { password, ...info } = user._doc; 
    res.status(200).json(info);
  } catch (err) {
    console.error("Get user error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;