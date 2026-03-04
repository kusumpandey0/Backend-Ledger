const {Router}=require("express")
const transactionController=require("../controllers/transaction.controller")
const authMiddleware=require("../middleware/auth.middleware")

const transactionRoutes=Router()

/** POST /api/transaction/
 * create a new transaction
 */
transactionRoutes.post("/",authMiddleware.authMiddleware,transactionController.createTransactionController)

/**
 * POST /api/transaction/system/initial-funds
 * create initial funds for system
 */
transactionRoutes.post("/system/initial-funds/",authMiddleware.authSystemMiddleware,transactionController.createInitialFundsTransactionController)
module.exports=transactionRoutes