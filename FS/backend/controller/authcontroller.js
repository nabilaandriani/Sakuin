const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const unauthorized = (res, message = "Sesi tidak valid, silakan login ulang.") =>
  res.status(401).json({ success: false, message });

// Butuh cookie-parser (app.use(cookieParser())) agar req.cookies terisi
const verifyToken = async (req, res, next) => {
  const token = req.cookies?.token;

  if (!token) return unauthorized(res, "Silakan login terlebih dahulu.");

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    return unauthorized(res);
  }

  try {
    const { rows } = await pool.query(
      "SELECT token_version FROM users WHERE id = $1",
      [decoded.id]
    );

    // Token yang dibuat sebelum password diganti punya versi lama → ditolak.
    // Token lama tanpa "tv" dianggap versi 0, jadi tetap berlaku sampai reset pertama.
    if (rows.length === 0 || (decoded.tv ?? 0) !== rows[0].token_version) {
      return unauthorized(res);
    }
  } catch (error) {
    console.error("AUTH MIDDLEWARE ERROR:", error);
    return res
      .status(500)
      .json({ success: false, message: "Terjadi kesalahan server" });
  }

  req.user = { id: decoded.id, email: decoded.email };
  return next();
};

module.exports = { verifyToken };