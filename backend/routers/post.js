const express = require('express')
const router = express.Router()
const Post = require('../models/Post')
const Comment = require('../models/Comments')
const verifyToken = require('../verifyToken')

// Create a new post
router.post("/create", verifyToken, async (req, res) => {
  try {
    console.log("👉 BODY:", req.body);
    console.log("👉 USER:", req.user);

    if (!req.user) {
      return res.status(401).json("User not authenticated");
    }

    const newPost = new Post({
      title: req.body.title,
      desc: req.body.desc,
      categories: req.body.categories || [],
      photo: req.body.photo || "",
      userId: req.user.id || req.user._id,   // ✅ FIX
      username: req.user.username || "unknown"
    });

    const savedPost = await newPost.save();

    console.log("✅ POST CREATED:", savedPost);

    res.status(200).json(savedPost);

  } catch (err) {
    console.log("🔥 FINAL ERROR:", err);
    res.status(500).json(err.message);
  }
});
// Update a post
router.put("/:id", verifyToken, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json("Post not found");
    if (post.userId !== req.user.id) return res.status(403).json("Not allowed");

    const updatedPost = await Post.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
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
    if (post.userId !== req.user.id) return res.status(403).json("Not allowed");

    await Post.findByIdAndDelete(req.params.id);
    await Comment.deleteMany({ postId: req.params.id }); // lowercase postId
    res.status(200).json("Post deleted");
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

// Get all posts (with optional search)
router.get("/", async (req, res) => {
  try {
    const searchFilter = req.query.search
      ? { title: { $regex: req.query.search, $options: "i" } }
      : {};

    const posts = await Post.find(searchFilter);
    res.status(200).json(posts);
  } catch (err) {
    res.status(500).json(err);
  }
});

// Get posts by user
router.get("/user/:userId", async (req, res) => {
  try {
    const posts = await Post.find({ userId: req.params.userId });
    res.status(200).json(posts);
  } catch (err) {
    res.status(500).json(err);
  }
});

module.exports = router;