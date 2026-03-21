const express = require("express");
const router = express.Router();
const Comment = require("../models/Comment");
const verifyToken = require("../verifyToken");

// ================= CREATE COMMENT =================
router.post("/create", verifyToken, async (req, res) => {
  const { comment, author, postId } = req.body;
  
  // ✅ IMPORTANT: Always use the ID from the verified token for security
  const userId = req.user.id; 

  if (!comment || !author || !postId) {
    return res.status(400).json({ error: "All fields are required" });
  }

  try {
    const newComment = new Comment({
      comment,
      author,
      postId,
      userId, 
    });

    const savedComment = await newComment.save();
    res.status(201).json(savedComment);
  } catch (err) {
    console.error("Create comment error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ================= UPDATE COMMENT =================
router.put("/:id", verifyToken, async (req, res) => {
  const { comment } = req.body;

  if (!comment) return res.status(400).json({ error: "Comment text is required" });

  try {
    const existingComment = await Comment.findById(req.params.id);
    if (!existingComment) return res.status(404).json({ error: "Comment not found" });

    // ✅ FIX: Use .toString() because MongoDB IDs are Objects. 
    // If you don't use .toString(), "65a..." !== "65a..." might actually return true.
    if (existingComment.userId.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: "You can only update your own comments!" });
    }

    const updatedComment = await Comment.findByIdAndUpdate(
      req.params.id,
      { $set: { comment } },
      { new: true }
    );
    res.status(200).json(updatedComment);
  } catch (err) {
    console.error("Update comment error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ================= DELETE COMMENT =================
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ error: "Comment not found" });

    // ✅ FIX: Use .toString() for accurate ID comparison
    if (comment.userId.toString() !== req.user.id.toString()) {
      return res.status(403).json({ error: "You can only delete your own comments!" });
    }

    await Comment.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: "Comment deleted successfully" });
  } catch (err) {
    console.error("Delete comment error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ================= GET COMMENTS BY POST =================
router.get("/post/:postId", async (req, res) => {
  try {
    // We use .sort({ createdAt: -1 }) to show the newest comments first
    const comments = await Comment.find({ postId: req.params.postId }).sort({ createdAt: -1 });
    res.status(200).json(comments);
  } catch (err) {
    console.error("Get comments error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;