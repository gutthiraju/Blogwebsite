const express = require('express')
const router = express.Router()
const Post = require('../models/Post')
const Comment = require('../models/Comment')
const verifyToken = require('../verifyToken')

// Create a new post
router.post("/create", verifyToken, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json("User not authenticated");
    }

    const newPost = new Post({
      ...req.body, // Spread body for cleaner code
      userId: req.user.id,
      username: req.user.username
    });

    const savedPost = await newPost.save();
    res.status(200).json(savedPost);
  } catch (err) {
    res.status(500).json(err.message);
  }
});

// Update a post
router.put("/:id", verifyToken, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json("Post not found");
    
    // ✅ FIX: Use .toString() for safe comparison
    if (post.userId.toString() !== req.user.id.toString()) {
      return res.status(403).json("You can only update your own posts");
    }

    const updatedPost = await Post.findByIdAndUpdate(
      req.params.id, 
      { $set: req.body }, 
      { new: true }
    );
    res.status(200).json(updatedPost);
  } catch (err) {
    res.status(500).json(err);
  }
});

// Delete a post
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json("Post not found");
    
    // ✅ FIX: Use .toString() for safe comparison
    if (post.userId.toString() !== req.user.id.toString()) {
      return res.status(403).json("You can only delete your own posts");
    }

    await Post.findByIdAndDelete(req.params.id);
    await Comment.deleteMany({ postId: req.params.id }); 
    res.status(200).json("Post and its comments deleted successfully");
  } catch (err) {
    res.status(500).json(err);
  }
});

// Get all posts (with optional search + sorting)
router.get("/", async (req, res) => {
  try {
    const searchFilter = req.query.search
      ? { title: { $regex: req.query.search, $options: "i" } }
      : {};

    // ✅ UPDATE: Added .sort({ createdAt: -1 }) to show newest first
    const posts = await Post.find(searchFilter).sort({ createdAt: -1 });
    res.status(200).json(posts);
  } catch (err) {
    res.status(500).json(err);
  }
});

// Get posts by user (for the "My Blogs" page)
router.get("/user/:userId", async (req, res) => {
  try {
    const posts = await Post.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.status(200).json(posts);
  } catch (err) {
    res.status(500).json(err);
  }
});

// Get post details
router.get("/:id", async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json("Post not found");
    res.status(200).json(post);
  } catch (err) {
    res.status(500).json(err);
  }
});

module.exports = router;