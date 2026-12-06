const express = require("express");
const router = express.Router();

const auth = require("../middleware/authMidlleware");

const {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getSummary,
} = require("../controller/transactioncontroller");

router.get("/summary", auth, getSummary);
router.get("/", auth, getTransactions);
router.post("/", auth, createTransaction);
router.put("/:id", auth, updateTransaction);
router.delete("/:id", auth, deleteTransaction);

module.exports = router;