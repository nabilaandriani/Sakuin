
const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
  try {
    const jwtSecret = process.env.JWT_SECRET?.trim();

    if (
      typeof jwtSecret !== "string" ||
      jwtSecret.trim().length < 32
    ) {
      console.error("JWT configuration is invalid");

      return res.status(500).json({
        success: false,
        message: "Konfigurasi autentikasi server bermasalah",
      });
    }

    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Token tidak ditemukan. Silakan login kembali.",
      });
    }

    const decoded = jwt.verify(
      token,
      jwtSecret.trim(),
      {
        algorithms: ["HS256"],
      }
    );

    if (
      !decoded ||
      typeof decoded !== "object" ||
      decoded.id === undefined ||
      decoded.id === null ||
      String(decoded.id).trim() === ""
    ) {
      return res.status(401).json({
        success: false,
        message: "Token autentikasi tidak valid.",
      });
    }

    req.user = {
      id: decoded.id,
      email: decoded.email,
    };

    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Sesi login telah berakhir. Silakan login kembali.",
      });
    }

    if (
      error.name === "JsonWebTokenError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Token autentikasi tidak valid.",
      });
    }

    console.error("AUTH MIDDLEWARE ERROR:", error.message);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan autentikasi.",
    });
  }
};

module.exports = authMiddleware;
