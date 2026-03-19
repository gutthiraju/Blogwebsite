const express = require('express');
const app = express();
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
dotenv.config();
const multer = require('multer');
const path = require('path');
const cookieParser = require('cookie-parser');

const authRoute = require('./routers/auth');
const userRoute = require('./routers/user');
const postRoute = require('./routers/post');
const commentRoute = require('./routers/comment');
const fs = require("fs");

// Ensure images folder exists
if (!fs.existsSync("./images")) fs.mkdirSync("./images");

// CORS
app.use(cors({
 origin: 'http://localhost:3000',
 credentials: true,
}));

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use("/images", express.static(path.join(__dirname, "/images")));

// Routes
app.use("/api/auth", authRoute);
app.use("/api/users", userRoute);
app.use("/api/posts", postRoute);
app.use("/api/comments", commentRoute);

// Multer upload
const storage = multer.diskStorage({
 destination: (req, file, fn) => fn(null, "images"),
 filename: (req, file, fn) => fn(null, Date.now() + "-" + file.originalname)
});
const upload = multer({ storage });

app.post("/api/upload", upload.single("file"), (req, res) => {
 res.status(200).json({ filename: req.file.filename });
});

// MongoDB connection
const connectDB = async () => {
 try {
  await mongoose.connect(process.env.MONGO_URL);
  console.log("MongoDB connected successfully");
 } catch (err) {
  console.error("DB connection error:", err);
  process.exit(1);
 }
}

// Start server
const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => console.log("Server running on port " + PORT));
});