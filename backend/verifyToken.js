const jwt = require('jsonwebtoken')
const verifyToken = (req,res,next)=>{
 const token =req.cookies.token
 if(!token){
  return res.status(401).json("you are not authenticated");
 }
 jwt.verify(token,process.env.SECRET,(err,data)=>{

  if(err){
  return res.status(403).json("Token is invalid");
 }
req.user = data
next();
});
};
module.exports = verifyToken