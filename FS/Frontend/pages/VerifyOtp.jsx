
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

import {
  CheckCircle,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";

import logo from "../asset/logo.png";
import "../style/login.css";

const BACKEND_URL =
  `${import.meta.env.VITE_API_URL}/api/profile`, || "https://`${import.meta.env.VITE_API_URL}/api/profile`,";

export default function VerifyOtp() {
  const navigate = useNavigate();

  const [email] = useState(
    () => localStorage.getItem("verifyEmail")
  );

  const [otp, setOtp] = useState("");
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const toastTimer = useRef(null);
  const redirectTimer = useRef(null);

  useEffect(() => {
    if (!email) {
      navigate("/register", { replace: true });
    }
  }, [email, navigate]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }

      if (redirectTimer.current) {
        clearTimeout(redirectTimer.current);
      }
    };
  }, []);

  const showToast = (message, type = "success") => {
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }

    setToast({
      show: true,
      message,
      type,
    });

    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({
        ...prev,
        show: false,
      }));
    }, 2500);
  };

  // ======================================================
  // HANDLE OTP INPUT
  // ======================================================

  const handleOtpChange = (e) => {
    const value = e.target.value
      .replace(/\D/g, "")
      .slice(0, 6);

    setOtp(value);
  };

  // ======================================================
  // VERIFY OTP
  // ======================================================

  const handleVerify = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    if (!email) {
      showToast(
        "Email verifikasi tidak ditemukan. Silakan daftar kembali.",
        "error"
      );
      return;
    }

if (!/^\d{6}$/.test(otp)) {
      showToast(
        "Masukkan OTP yang terdiri dari 6 digit angka.",
        "error"
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(
        `${BACKEND_URL}/api/auth/verify-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            email,
            otp,
          }),
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccess(true);
        setOtp("");

        localStorage.removeItem("verifyEmail");

        redirectTimer.current = setTimeout(() => {
          navigate("/login", { replace: true });
        }, 1800);
      } else {
        showToast(
          data.message || "Verifikasi OTP gagal.",
          "error"
        );
      }
    } catch (error) {
      console.error("OTP verification error:", error);

      showToast(
        "Terjadi kesalahan koneksi ke server.",
        "error"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ======================================================
  // RENDER
  // ======================================================

  if (!email) {
    return null;
  }
  
  return (
    <div className="login-page">

      {/* TOAST */}
      {toast.show && (
        <div className={`toast-login ${toast.type}`}>
          <div className="toast-content-login">

            <div className="toast-icon-wrapper">
              {toast.type === "success" ? (
                <CheckCircle size={18} />
              ) : (
                <AlertCircle size={18} />
              )}
            </div>

            <span>{toast.message}</span>

          </div>
        </div>
      )}

      <div className="login-ambient-glow login-sphere-one"></div>
      <div className="login-ambient-glow login-sphere-two"></div>

      <div className="login-central-shell">

        <div className="login-logo">
          <img src={logo} alt="Logo Sakuin" />
        </div>

        <div className="login-card">

          {!success ? (
            <>

              <div
                style={{
                  textAlign: "center",
                  marginBottom: "22px",
                }}
              >
                <ShieldCheck
                  size={42}
                  color="#0E4834"
                />

                <h2 style={{ marginTop: "12px" }}>
                  Verifikasi OTP
                </h2>

                <p className="sub">
                  Masukkan kode OTP yang dikirim ke email kamu
                </p>

                <p
                  style={{
                    fontSize: "13px",
                    color: "#64748B",
                    marginTop: "8px",
                  }}
                >
                  {email}
                </p>
              </div>

              <form onSubmit={handleVerify}>

                <div className="login-field-group">
                  <label htmlFor="verification-otp">
                    Kode OTP
                  </label>

                  <div className="input-box">
                    <input
                      id="verification-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="Masukkan 6 digit OTP"
                      value={otp}
                      onChange={handleOtpChange}
                      disabled={isSubmitting}
                      required
                    />
                  </div>
                </div>

                <button
                  className="login-btn"
                  type="submit"
                  disabled={isSubmitting || otp.length !== 6}
                >
                  {isSubmitting ? "Memverifikasi..." : "Verifikasi"}
                </button>

              </form>

            </>
          ) : (

            <div
              style={{
                textAlign: "center",
                padding: "20px 0",
              }}
            >
              <div className="success-circle">
                ✓
              </div>

              <h2>Verifikasi Berhasil</h2>

              <p
                className="sub"
                style={{ marginTop: "12px" }}
              >
                Email kamu berhasil diverifikasi.
                <br />
                Mengalihkan ke login...
              </p>
            </div>

          )}

        </div>
      </div>
    </div>
  );
}
