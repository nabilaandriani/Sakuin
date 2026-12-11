
const pool = require("../config/db");
const bcrypt = require("bcryptjs");
const otpGenerator = require("otp-generator");
const jwt = require("jsonwebtoken");
const { sendEmail } = require("../utils/sendEmail");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
});

const getClearCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/",
});

const isJwtSecretValid = () =>
  typeof process.env.JWT_SECRET === "string" &&
  process.env.JWT_SECRET.trim().length >= 32;

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const generateOtp = () =>
  otpGenerator.generate(6, {
    upperCaseAlphabets: false,
    lowerCaseAlphabets: false,
    specialChars: false,
  });

const otpEmailHtml = (name, otp) => `
  <div style="font-family: Arial; padding: 24px; background:#f8fafc;">
    <h2 style="color:#0E4834;">Verifikasi Akun Sakuin</h2>
    <p>Halo ${escapeHtml(name)},</p>
    <p>Gunakan kode OTP berikut:</p>
    <div style="font-size:32px; font-weight:bold; letter-spacing:8px; color:#10B981; margin:24px 0;">
      ${otp}
    </div>
    <p>OTP berlaku selama <b>5 menit</b></p>
  </div>
`;

const register = async (req, res) => {
  try {
    const name = String(req.body.name ?? "").trim();
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const password = String(req.body.password ?? "");

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Semua data wajib diisi!",
      });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Format email tidak valid!",
      });
    }

    const userExist = await pool.query(
      "SELECT id, is_verified FROM users WHERE LOWER(email) = $1",
      [email]
    );

    const existing = userExist.rows[0];

    if (existing && existing.is_verified) {
      return res.status(400).json({
        success: false,
        message: "Email sudah terdaftar!",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const otp = generateOtp();
    const otpExpired = new Date(Date.now() + 5 * 60 * 1000);

    if (existing) {
      await pool.query(
        `UPDATE users
         SET name = $1, email = $2, password = $3, otp = $4, otp_expired_at = $5
         WHERE id = $6`,
        [name, email, hashedPassword, otp, otpExpired, existing.id]
      );
    } else {
      await pool.query(
        `INSERT INTO users (name, email, password, otp, otp_expired_at, is_verified)
         VALUES ($1, $2, $3, $4, $5, false)`,
        [name, email, hashedPassword, otp, otpExpired]
      );
    }

    try {
      await sendEmail({
        to: email,
        subject: "Verifikasi OTP Sakuin",
        html: otpEmailHtml(name, otp),
      });
    } catch (mailError) {
      console.error("Gagal kirim email OTP:", mailError);

      return res.status(502).json({
        success: false,
        message: "Gagal mengirim email OTP. Coba lagi beberapa saat.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "OTP berhasil dikirim!",
      email,
    });
  } catch (error) {
    console.error("REGISTER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
};

const verifyOtp = async (req, res) => {
  try {
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const otp = String(req.body.otp ?? "").trim();

    const user = await pool.query(
      "SELECT * FROM users WHERE LOWER(email) = $1",
      [email]
    );

    if (user.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "User tidak ditemukan",
      });
    }

    const userData = user.rows[0];

    if (!userData.otp || userData.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: "OTP salah!",
      });
    }

    if (
      !userData.otp_expired_at ||
      new Date() > new Date(userData.otp_expired_at)
    ) {
      return res.status(400).json({
        success: false,
        message: "OTP sudah expired!",
      });
    }

    await pool.query(
      `UPDATE users
       SET is_verified = true,
           otp = null,
           otp_expired_at = null
       WHERE id = $1`,
      [userData.id]
    );

    return res.status(200).json({
      success: true,
      message: "Email berhasil diverifikasi!",
    });
  } catch (error) {
    console.error("VERIFY OTP ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
};

const login = async (req, res) => {
  try {
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const password = String(req.body.password ?? "");

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email dan password wajib diisi!",
      });
    }

    const user = await pool.query(
      `SELECT id, name, email, password, is_verified
       FROM users
       WHERE LOWER(email) = $1`,
      [email]
    );

    if (user.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Akun tidak ditemukan!",
      });
    }

    const userData = user.rows[0];

    if (!userData.is_verified) {
      return res.status(400).json({
        success: false,
        message: "Verifikasi email terlebih dahulu!",
      });
    }

    const validPassword = await bcrypt.compare(
      password,
      userData.password
    );

    if (!validPassword) {
      return res.status(400).json({
        success: false,
        message: "Password salah!",
      });
    }

    if (!isJwtSecretValid()) {
      console.error("JWT_SECRET tidak valid");

      return res.status(500).json({
        success: false,
        message: "Konfigurasi autentikasi server bermasalah",
      });
    }

    const token = jwt.sign(
      {
        id: userData.id,
        email: userData.email,
      },
      process.env.JWT_SECRET.trim(),
      {
        expiresIn: "7d",
        algorithm: "HS256",
      }
    );

    res.cookie("token", token, getCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Login berhasil!",
      data: {
        id: userData.id,
        name: userData.name,
        email: userData.email,
      },
    });
  } catch (error) {
    console.error("LOGIN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
};

const sendResetOtp = async (req, res) => {
  try {
    const email = String(req.body.email ?? "").trim().toLowerCase();

    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Format email tidak valid!",
      });
    }

    const user = await pool.query(
      "SELECT id FROM users WHERE LOWER(email) = $1",
      [email]
    );

    if (user.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Email tidak ditemukan!",
      });
    }

    const otp = generateOtp();
    const otpExpired = new Date(Date.now() + 5 * 60 * 1000);

    await pool.query(
      `UPDATE users
       SET otp = $1, otp_expired_at = $2
       WHERE id = $3`,
      [otp, otpExpired, user.rows[0].id]
    );

    await sendEmail({
      to: email,
      subject: "Reset Password Sakuin",
      html: `
        <div style="font-family:Arial; padding:24px; background:#f8fafc;">
          <h2 style="color:#10B981;">Reset Password</h2>
          <p>Gunakan kode OTP berikut:</p>
          <div style="font-size:32px; font-weight:bold; letter-spacing:8px; color:#10B981; margin:24px 0;">
            ${otp}
          </div>
          <p>OTP berlaku <b>5 menit</b></p>
        </div>
      `,
    });

    return res.status(200).json({
      success: true,
      message: "OTP berhasil dikirim!",
    });
  } catch (error) {
    console.error("SEND RESET OTP ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
};

const verifyResetOtp = async (req, res) => {
  try {
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const otp = String(req.body.otp ?? "").trim();

    const user = await pool.query(
      `SELECT id, otp, otp_expired_at
       FROM users
       WHERE LOWER(email) = $1`,
      [email]
    );

    if (user.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "User tidak ditemukan!",
      });
    }

    const userData = user.rows[0];

    if (!userData.otp || userData.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: "OTP salah!",
      });
    }

    if (
      !userData.otp_expired_at ||
      new Date() > new Date(userData.otp_expired_at)
    ) {
      return res.status(400).json({
        success: false,
        message: "OTP expired!",
      });
    }

    return res.status(200).json({
      success: true,
      message: "OTP valid!",
    });
  } catch (error) {
    console.error("VERIFY RESET OTP ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

const resetPassword = async (req, res) => {
  try {
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const newPassword = String(req.body.newPassword ?? "");

    if (!email || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email dan password baru wajib diisi!",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password minimal 8 karakter!",
      });
    }

    const user = await pool.query(
      `SELECT id, otp, otp_expired_at
       FROM users
       WHERE LOWER(email) = $1`,
      [email]
    );

    if (user.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Email tidak ditemukan!",
      });
    }

    const userData = user.rows[0];

    if (
      !userData.otp ||
      !userData.otp_expired_at ||
      new Date() > new Date(userData.otp_expired_at)
    ) {
      return res.status(400).json({
        success: false,
        message: "Silakan verifikasi OTP terlebih dahulu!",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await pool.query(
      `UPDATE users
       SET password = $1,
           otp = null,
           otp_expired_at = null
       WHERE id = $2`,
      [hashedPassword, userData.id]
    );

    return res.status(200).json({
      success: true,
      message: "Password berhasil diperbarui!",
    });
  } catch (error) {
    console.error("RESET PASSWORD ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
};

const logout = (req, res) => {
  res.clearCookie("token", getClearCookieOptions());

  return res.status(200).json({
    success: true,
    message: "Logout berhasil!",
  });
};

const getMe = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Sesi pengguna tidak valid.",
      });
    }

    const result = await pool.query(
      "SELECT id, name, email FROM users WHERE id = $1",
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Pengguna tidak ditemukan.",
      });
    }

    return res.status(200).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error("GET ME ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server.",
    });
  }
};

module.exports = {
  register,
  verifyOtp,
  login,
  sendResetOtp,
  verifyResetOtp,
  resetPassword,
  logout,
  getMe,
};
