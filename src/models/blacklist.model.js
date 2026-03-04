const mongoose = require("mongoose");
const tokenBlacklistSchema = new mongoose.Schema({
    token: {
        type: String,
        required: [true, "Token is required for creating a token blacklist"],
        immutable: true,
    }
},{timestamps:true})
tokenBlacklistSchema.index({createdAt:1},{expireAfterSeconds:60*60*24*30})

const tokenBlacklistModel = mongoose.model("tokenBlacklist", tokenBlacklistSchema  );

module.exports=tokenBlacklistModel
