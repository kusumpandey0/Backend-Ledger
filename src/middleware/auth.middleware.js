const userModel=require("../models/user.model")
const jwt=require("jsonwebtoken")

const authMiddleware = async (req, res, next) => {
    const token=req.cookies.token || req.headers.authorization?.split(" ")[1]
    if(!token){
        return res.status(401).json({
            message:"Unauthorized access,token is missing"
        })
    }

    const isBlacklistedToken=await tokenBlacklistModel.findOne({token})
    if(isBlacklistedToken){
        return res.status(401).json({
            message:"Unauthorized access,token is invalid"
        })
    }
    try{
        const decodedToken=jwt.verify(token,process.env.JWT_SECRET)
        const user=await userModel.findById(decodedToken.userID)
        req.user=user
        return next()
    }
    catch(err){
        return res.status(401).json({
            message:"Unauthorized access,token is invalid"
        }
        )}
}

async function authSystemMiddleware(req,res,next){
   const token=req.cookies.token || req.headers.authorization?.split(" ")[1]
   if(!token){
       return res.status(401).json({
           message:"Unauthorized access,token is missing"
       })
   }
       const isBlacklistedToken=await tokenBlacklistModel.findOne({token})
    if(isBlacklistedToken){
        return res.status(401).json({
            message:"Unauthorized access,token is invalid"
        })
    }
   try{
    const decoded=jwt.verify(token,process.env.JWT_SECRET)
    const user=await userModel.findById(decoded.userID).select("+systemUser")
    if(!user.systemUser){
        return res.status(403).json({
            message:"Forbidden access,not a system user"
        })
    }
    req.user=user
    return next()
   }
   catch(err){
    return res.status(401).json({
        message:"Unauthorized access,token is invalid"
    }
    )}
}

module.exports={authMiddleware,authSystemMiddleware}