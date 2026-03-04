const express = require("express");
const accountController = require("../controllers/account.controller");
const authMiddleware = require("../middleware/auth.middleware");

const router = express.Router();

/**POST /api/account/create
 * create a new account
 * protected route
 */
router.post(
  "/",
  authMiddleware.authMiddleware,
  accountController.createAccountController,
);

/**GET /api/account/
 * get all accounts
 * protected route
 */
router.get("/", authMiddleware.authMiddleware, accountController.getUserAccountsController);

/**GET /api/account/balance/:accountid */
router.get("/balance/:accountid",authMiddleware.authMiddleware, accountController.getAccountBalanceController);
module.exports = router;
