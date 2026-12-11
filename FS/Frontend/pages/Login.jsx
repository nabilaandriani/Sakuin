
import { useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";

import {
  Mail,
  Lock,
  EyeOff,
  Eye,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

import logo from "../asset/logo.png";
import "../style/login.css";
import { GoArrowLeft } from "react-icons/go";

const BACKEND_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/+$/, "");

export default function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [checkingSession, setCheckingSession] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toastTimer = useRef(null);
  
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

  // Bersihkan timer ketika komponen dilepas
  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
    };
  }, []);

  // ======================================================
  // CHECK LOGIN SESSION
  // ======================================================

  useEffect(() => {
    let isMounted = true;

    const checkLogin = async () => {
      try {
        const response = await fetch(
          `${BACKEND_URL}/api/auth/me`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
          }
        );

        if (!response.ok) {
          return;
        }

        const data = await response.json();

        if (isMounted && data.success) {
          navigate("/dashboard", { replace: true });
        }
      } catch (error) {
        console.error("Session check error:", error);
      } finally {
        if (isMounted) {
          setCheckingSession(false);
        }
      }
    };

    checkLogin();

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  // ======================================================
  // LOGIN
  // ======================================================

  const handleLogin = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      showToast("Isi email dan password!", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(
        `${BACKEND_URL}/api/auth/login`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            email: cleanEmail,
            password,
          }),
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        setPassword("");

        showToast("Login berhasil!", "success");

        setTimeout(() => {
          navigate("/dashboard", { replace: true });
        }, 1200);
      } else {
        showToast(
          data.message || "Email atau password salah!",
          "error"
        );
      }
    } catch (error) {
      console.error("Login error:", error);

      showToast(
        "Terjadi kesalahan koneksi ke server.",
        "error"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ======================================================
  // LOADING SESSION
  // ======================================================

  if (checkingSession) {
    return null;
  }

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
          <img src={logo} alt="Logo Sakuin" />
        </div>

        <div className="login-card">

          <h2>Masuk</h2>

          <p className="sub">
            Masukkan email dan password untuk mengakses Sakuin
          </p>

          <form onSubmit={handleLogin}>

            {/* EMAIL */}
            <div className="login-field-group">
              <label htmlFor="login-email">Email</label>

              <div className="input-box">
                <Mail size={18} />

                <input
                  id="login-email"
                  type="email"
                  placeholder="email@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  maxLength={254}
                  required
                  disabled={isSubmitting}
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div className="login-field-group">

              <div className="label-row">
                <label htmlFor="login-password">Password</label>

                <span
                  className="forgot"
                  onClick={() => navigate("/forgot-password")}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      navigate("/forgot-password");
                    }
                  }}
                >
                  Lupa Password?
                </span>
              </div>

              <div className="input-box">
                <Lock size={18} />

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Masukkan Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  disabled={isSubmitting}
                />

                {showPassword ? (
                  <Eye
                    size={18}
                    className="eye"
                    onClick={() => setShowPassword(false)}
                  />
                ) : (
                  <EyeOff
                    size={18}
                    className="eye"
                    onClick={() => setShowPassword(true)}
                  />
                )}
              </div>
            </div>

            {/* LOGIN BUTTON */}
            <button
              className="login-btn"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Memproses..." : "Masuk"}
            </button>

          </form>

          <p className="bottom-text">
            Belum punya akun?

            <span onClick={() => navigate("/register")}>
              {" "}Daftar sekarang
            </span>
          </p>

        </div>
      </div>
    </div>
  );
}
