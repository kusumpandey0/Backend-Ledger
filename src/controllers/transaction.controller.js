const transactionModel = require("../models/transaction.model");
const ledgerModel = require("../models/ledger.model");
const emailService = require("../services/email.service");
const accountModel = require("../models/account.model");
const userModel = require("../models/user.model");
const mongoose = require("mongoose");
/**
 * Create a new transaction
 * The 10 step transfer flow:
 * 1. Validate request
 * 2. Validate idempotency key
 * 3. check accoutn status
 * 4. Derive sender balance fron ledger
 * 5. Create transaction (PENDING)
 * 6. Create DEBIT ledger entry
 * 7. Create CREDIT ledger entry
 * 8. Mark transaction as COMPLETED
 * 9. Commit MONGODB Session
 * 10. Send email notification
 */
async function createTransactionController(req, res) {
  /**1.Validate request */
  const { fromAccount, toAccount, amount, idempotencyKey } = req.body;
  if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message:
        " fromAccount, toAccount, amount and idempotencyKey are required",
    });
  }
  const fromUserAccount = await accountModel.findOne({ _id: fromAccount });
  const toUserAccount = await accountModel.findOne({ _id: toAccount });

  if (!fromUserAccount || !toUserAccount) {
    return res.status(400).json({
      message: "Invalid fromAccount or toAccount",
    });
  }
  /**2.Validate idempotency key */
  const isTransactionAlreadyExists = await transactionModel.findOne({
    idempotencyKey: idempotencyKey,
  });
  if (isTransactionAlreadyExists) {
    if (isTransactionAlreadyExists.status === "PENDING") {
      return res.status(200).json({
        message: "Transaction is being processed.",
      });
    }
    if (isTransactionAlreadyExists.status === "COMPLETED") {
      return res.status(200).json({
        message: "Transaction already processed.",
        transaction: isTransactionAlreadyExists,
      });
    }
    if (isTransactionAlreadyExists.status === "FAILED") {
      return res.status(500).json({
        message: "Transaction processing failed previously.",
      });
    }
    if (isTransactionAlreadyExists.status === "REVERSED") {
      return res.status(200).json({
        message: "Transaction was reversed, please retry.",
      });
    }
  }
  /**3.Check account status */
  if (
    fromUserAccount.status !== "ACTIVE" ||
    toUserAccount.status !== "ACTIVE"
  ) {
    return res.status(400).json({
      message: "Both fromAccount and toAccount should be ACTIVE",
    });
  }

  /**4.Derive sender balance */
  const balance = await fromUserAccount.getBalance();
  if (balance < amount) {
    return res.status(400).json({
      message: `Insufficient balance. Current balance is ${balance}. Requested amount is ${amount}`,
    });
  }
try{
  /**5.Create transaction */
  const session = await mongoose.startSession();
  session.startTransaction();

  const transaction = new transactionModel(
    {
      fromAccount,
      toAccount,
      amount,
      idempotencyKey,
      status: "PENDING",
    }
  );
  await transaction.save({ session });
  /**6.Create Debit ledger entry*/
  const debitLedgerEntry = await ledgerModel.create([
    {
      account: fromAccount,
      type: "DEBIT",
      amount,
      transaction: transaction._id,
    }],
    { session },
  );
  await (()=>{
    return new Promise((resolve)=>setTimeout(resolve,100*1000))
  })()
  /**7.Create Credit ledger entry */
  const creditLedgerEntry = await ledgerModel.create([
    {
      account: toAccount,
      type: "CREDIT",
      amount,
      transaction: transaction._id,
    }],
    { session },
  );

  /**8.Mark transaction as COMPLETED */
  transaction.status = "COMPLETED";
  await transaction.save({ session });
  /**9.Commit MONGODB Session */
  await session.commitTransaction();
  await session.endSession();
}catch(err){
    return res.status(400).json({
      message:"Transaction is PENDING due to some error, Please retry after some time",
      error:err
    })
}
  /**10.Send email notification */
  await emailService.sendTransactionEmail(
    req.user.email,
    req.user.name,
    amount,
    toAccount,
  );
   return res.status(200).json({
   message:"Transaction processed successfully",
   transaction
 })
}

async function createInitialFundsTransactionController(req, res) {
  const { toAccount, amount, idempotencyKey } = req.body;
  if (!toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message: " toAccount, amount and idempotencyKey are required",
    });
  }
  const toUserAccount = await accountModel.findOne({ _id: toAccount });

  if (!toUserAccount) {
    return res.status(400).json({
      message: "Invalid toAccount",
    });
  }
const systemUser = await userModel.findOne({ systemUser: true });

if (!systemUser) {
  return res.status(404).json({
    message: "System user not found",
  });
}

const fromUserAccount = await accountModel.findOne({
  user: systemUser._id,
});

if (!fromUserAccount) {
  return res.status(400).json({
    message: "System user account not found",
  });
}

  const session = await mongoose.startSession();
  session.startTransaction();
  const transaction = new transactionModel(
    {
      fromAccount: fromUserAccount._id,
      toAccount: toAccount,
      amount,
      idempotencyKey,
      status: "PENDING",
    },
  );
  await transaction.save({ session });
  const debitLedgerEntry = await ledgerModel.create([
    {
      account: fromUserAccount._id,
      type: "DEBIT",
      amount,
      transaction: transaction._id,
    }],
    { session },
  );
  const creditLedgerEntry = await ledgerModel.create([
    {
      account: toAccount,
      type: "CREDIT",
      amount,
      transaction: transaction._id,
    }],
    { session },
  );
  transaction.status = "COMPLETED";
  await transaction.save({ session });
  await session.commitTransaction();
  await session.endSession();

  return res.status(201).json({
    message: "Initial funds transaction created successfully",
    transaction,
  });
}
module.exports = {
  createTransactionController,
  createInitialFundsTransactionController,
};
