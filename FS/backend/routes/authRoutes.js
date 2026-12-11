
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  register,
  verifyOtp,
  login,
  sendResetOtp,
  verifyResetOtp,
  resetPassword,
  logout,
  getMe,
} = require("../controller/authcontroller");

router.post("/register", register);
router.post("/verify-otp", verifyOtp);
router.post("/login", login);
router.post("/send-reset-otp", sendResetOtp);
router.post("/verify-reset-otp", verifyResetOtp);
router.post("/reset-password", resetPassword);

router.post("/logout", logout);
router.get("/me", authMiddleware, getMe);

module.exports = router;
