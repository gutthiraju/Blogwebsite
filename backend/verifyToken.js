const jwt = require("jsonwebtoken");

/**
 * Middleware to verify JWT from Headers or Cookies
 */
const verifyToken = (req, res, next) => {
  // 1. Try to get token from Authorization Header (Bearer TOKEN)
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  } 
  // 2. Fallback: Try to get token from Cookies (if using cookie-parser)
  else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  // If no token is found at all
  if (!token) {
    return res.status(401).json({ message: "Access Denied: No token provided!" });
  }

  // 3. Verify the token using your SECRET key
  jwt.verify(token, process.env.SECRET, (err, data) => {
    if (err) {
      // 403 means the token exists but is invalid/expired
      return res.status(403).json({ message: "Token is invalid or expired!" });
    }

    /**
     * 4. Attach user data to the Request object
     * We normalize the ID to 'id' so your routes can use req.user.id
     */
    req.user = {
      id: data.id || data._id,
      username: data.username,
      email: data.email
    };

    // Move to the next middleware or route handler
    next();
  });
};

module.exports = verifyToken;