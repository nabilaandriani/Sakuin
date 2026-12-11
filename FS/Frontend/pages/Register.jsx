
import { useState, useEffect, useRef } from "react";
import {
  User,
  Mail,
  Lock,
  EyeOff,
  Eye,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import logo from "../asset/logo.png";
import "../style/login.css";
import { GoArrowLeft } from "react-icons/go";

const BACKEND_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/+$/, "");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const toastTimer = useRef(null);

  // TOAST STATE
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  // ======================================================
  // SHOW TOAST
  // ======================================================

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

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
    };
  }, []);

  // ======================================================
  // REGISTER
  // ======================================================

  const handleRegister = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    // Validasi input kosong
    if (
      !cleanName ||
      !cleanEmail ||
      !password ||
      !confirm
    ) {
      showToast("Isi semua data terlebih dahulu!", "error");
      return;
    }

    // Validasi nama
    if (cleanName.length < 2 || cleanName.length > 100) {
      showToast(
        "Nama harus terdiri dari 2 sampai 100 karakter!",
        "error"
      );
      return;
    }

    // Validasi email
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      cleanEmail.length > 254 ||
      !emailPattern.test(cleanEmail)
    ) {
      showToast("Format email tidak valid!", "error");
      return;
    }

    // Validasi password
    if (password.length < 8 || password.length > 72) {
      showToast(
        "Password harus terdiri dari 8 sampai 72 karakter!",
        "error"
      );
      return;
    }

    // Validasi konfirmasi password
    if (password !== confirm) {
      showToast("Password tidak sama!", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(
        `${BACKEND_URL}/api/auth/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            password,
          }),
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        // Simpan email sementara untuk proses verifikasi OTP.
        // Tidak menyimpan password atau token autentikasi.
        sessionStorage.setItem(
          "verifyEmail",
          email.trim().toLowerCase()
        );

        setPassword("");
        setConfirm("");

        showToast(
          "OTP berhasil dikirim!",
          "success"
        );

        setTimeout(() => {
          navigate("/verify-otp");
        }, 1200);
      } else {
        showToast(
          data.message || "Gagal mendaftar.",
          "error"
        );
      }
    } catch (error) {
      console.error("Register error:", error);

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

  return (
    <div className="login-page">

      <button
        className="login-back-btn"
        onClick={() => navigate("/")}
        aria-label="Kembali ke landing page"
        type="button"
      >
        <GoArrowLeft className="text-2xl" />
      </button>

      {/* TOAST */}
      {toast.show && (
        <div className={`toast-login ${toast.type}`}>
          <div className="toast-content-login">

            <div className="toast-icon-wrapper">
              {toast.type === "success" ? (
                <CheckCircle size={20} />
              ) : (
                <AlertCircle size={20} />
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
          <img
            src={logo}
            alt="Logo Sakuin"
          />
        </div>

        <div className="login-card">

          <h2>Daftar Akun</h2>

          <p className="sub">
            Mulai kelola finansialmu lebih pintar bersama Sakuin
          </p>

          <form onSubmit={handleRegister}>

            {/* NAMA */}
            <div className="login-field-group">
              <label htmlFor="register-name">
                Nama Lengkap
              </label>

              <div className="input-box">
                <User size={16} />

                <input
                  id="register-name"
                  type="text"
                  placeholder="Masukkan nama lengkap"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  maxLength={100}
                  required
                  disabled={isSubmitting}
                />
              </div>
            </div>

            {/* EMAIL */}
            <div className="login-field-group">
              <label htmlFor="register-email">
                Email
              </label>

              <div className="input-box">
                <Mail size={16} />

                <input
                  id="register-email"
                  type="email"
                  placeholder="email@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  maxLength={254}
                  required
                  disabled={isSubmitting}
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div className="login-field-group">
              <label htmlFor="register-password">
                Password
              </label>

              <div className="input-box">
                <Lock size={16} />

                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Buat Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  required
                  disabled={isSubmitting}
                />

                {showPassword ? (
                  <Eye
                    size={16}
                    className="eye"
                    onClick={() => setShowPassword(false)}
                  />
                ) : (
                  <EyeOff
                    size={16}
                    className="eye"
                    onClick={() => setShowPassword(true)}
                  />
                )}
              </div>
            </div>

            {/* KONFIRMASI PASSWORD */}
            <div className="login-field-group">
              <label htmlFor="register-confirm">
                Konfirmasi Password
              </label>

              <div className="input-box">
                <Lock size={16} />

                <input
                  id="register-confirm"
                  type={showConfirm ? "text" : "password"}
                  placeholder="Ulangi Password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  required
                  disabled={isSubmitting}
                />

                {showConfirm ? (
                  <Eye
                    size={16}
                    className="eye"
                    onClick={() => setShowConfirm(false)}
                  />
                ) : (
                  <EyeOff
                    size={16}
                    className="eye"
                    onClick={() => setShowConfirm(true)}
                  />
                )}
              </div>
            </div>

            {/* REGISTER BUTTON */}
            <button
              className="login-btn"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? "Memproses..."
                : "Daftar Sekarang"}
            </button>

          </form>

          <p className="bottom-text">
            Sudah punya akun?

            <span onClick={() => navigate("/login")}>
              {" "}Masuk
            </span>
          </p>

        </div>
      </div>
    </div>
  );
}
