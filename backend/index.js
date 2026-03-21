const express = require('express');
const app = express();
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const multer = require('multer');
const path = require('path');
const cookieParser = require('cookie-parser');
const fs = require("fs");

// 1. Load Env Vars
dotenv.config();

const authRoute = require('./routers/auth');
const userRoute = require('./routers/user');
const postRoute = require('./routers/post');
const commentRoute = require('./routers/comment');

// 2. Folder Setup (Cross-platform pathing)
const imagesPath = path.join(__dirname, "images");
if (!fs.existsSync(imagesPath)) {
  fs.mkdirSync(imagesPath, { recursive: true });
}

// 3. Robust CORS Configuration
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  process.env.FRONTEND_URL // Your Vercel/Netlify URL
].filter(Boolean); // Removes undefined/null if FRONTEND_URL isn't set yet

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like Postman or mobile)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

// 4. Middlewares
app.use(express.json());
app.use(cookieParser());
app.use("/images", express.static(imagesPath));

// 5. API Routes
app.use("/api/auth", authRoute);
app.use("/api/users", userRoute);
app.use("/api/posts", postRoute);
app.use("/api/comments", commentRoute);

// 6. Multer (Optimized for Production)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "images"),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + extension);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit safety
});

app.post("/api/upload", upload.single("file"), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Please upload a file" });
    res.status(200).json({ filename: req.file.filename });
  } catch (err) {
    res.status(500).json({ error: "Upload failed" });
  }
});

// 7. Global Error Handler (Prevents server from crashing on errors)
app.use((err, req, res, next) => {
  console.error("Internal Server Error:", err.stack);
  res.status(500).json({ error: "Something went wrong on the server!" });
});

// 8. DB Connection & Server Start
const PORT = process.env.PORT || 8000;

const startServer = async () => {
  try {
    if (!process.env.MONGO_URL) throw new Error("MONGO_URL missing in .env");
    
    await mongoose.connect(process.env.MONGO_URL);
    console.log("✅ Database Connected");

    app.listen(PORT, () => {
      console.log(`🚀 Server running at: http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err.message);
    process.exit(1);
  }
};

startServer();