const express =
require("express");

const router =
express.Router();

const auth = require("../middleware/authMidlleware");

const {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getSummary,
} = require(
  "../controller/transactioncontroller"
);

// SUMMARY
router.get(
  "/summary",
  getSummary
);

// AUTH
router.get("/summary", auth, getSummary);

// GET ALL
router.get(
  "/",
  getTransactions
);

// CREATE
router.post(
  "/",
  createTransaction
);

// UPDATE
router.put(
  "/:id",
  updateTransaction
);

// DELETE
router.delete(
  "/:id",
  deleteTransaction
);

module.exports =
router;