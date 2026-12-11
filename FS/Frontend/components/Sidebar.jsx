import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  CreditCard,
  Target,
  User,
  LogOut,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Sun,
  Moon,
} from "lucide-react";

import logo from "../asset/logo.png";
import "../style/sidebar.css";

// ======================================================
// NAVIGATION ITEMS
// ======================================================

const NAV_ITEMS = [
  {
    id: "dashboard",
    icon: LayoutDashboard,
    label: "Dashboard",
  },
  {
    id: "transactions",
    icon: CreditCard,
    label: "Transaksi",
  },
];

const FEATURE_ITEMS = [
  {
    id: "savings",
    icon: Target,
    label: "Dream Savings",
  },
];

const ACCOUNT_ITEMS = [
  {
    id: "profile",
    icon: User,
    label: "Profil",
  },
];

// ======================================================
// API CONFIGURATION
// ======================================================

const BACKEND_URL = "https://`${import.meta.env.VITE_API_URL}/api/profile`,";

// ======================================================
// SIDEBAR COMPONENT
// ======================================================

export default function Sidebar({ activePage }) {
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);

  const [page, setPage] = useState(
    activePage || "dashboard"
  );

  const [showLogoutModal, setShowLogoutModal] =
    useState(false);

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [user, setUser] = useState(null);

  const [isDarkMode, setIsDarkMode] = useState(() => {
    return (
      localStorage.getItem("cerminsaku_theme") === "dark"
    );
  });

  // ======================================================
  // UPDATE ACTIVE PAGE
  // ======================================================

  useEffect(() => {
    if (activePage) {
      setPage(activePage);
    }
  }, [activePage]);

  // ======================================================
  // FETCH USER PROFILE
  // ======================================================

  const fetchProfile = useCallback(async () => {
    try {
      const response = await fetch(
        `${BACKEND_URL}/api/profile`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (response.status === 401) {
        setUser(null);
        navigate("/login", { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error("Gagal mengambil profil pengguna.");
      }

      const result = await response.json();

      if (result.success && result.data) {
        setUser(result.data);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error("Profile Fetch Error:", error);
    }
  }, [navigate]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // ======================================================
  // LISTEN USER PROFILE UPDATE
  // ======================================================

  useEffect(() => {
    const handleUserUpdate = () => {
      fetchProfile();
    };

    window.addEventListener(
      "userUpdated",
      handleUserUpdate
    );

    return () => {
      window.removeEventListener(
        "userUpdated",
        handleUserUpdate
      );
    };
  }, [fetchProfile]);

  // ======================================================
  // DARK MODE
  // ======================================================

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.setAttribute(
        "data-theme",
        "dark"
      );

      localStorage.setItem(
        "cerminsaku_theme",
        "dark"
      );
    } else {
      document.documentElement.removeAttribute(
        "data-theme"
      );

      localStorage.setItem(
        "cerminsaku_theme",
        "light"
      );
    }
  }, [isDarkMode]);

  // ======================================================
  // NAVIGATION ROUTES
  // ======================================================

  const routes = {
    dashboard: "/dashboard",
    transactions: "/transactions",
    savings: "/savings",
    profile: "/profile",
  };

  const handleNav = (id) => {
    setPage(id);

    if (routes[id]) {
      navigate(routes[id]);
    }
  };

  // ======================================================
  // LOGOUT
  // ======================================================

  const handleConfirmLogout = async () => {
    if (isLoggingOut) return;

    try {
      setIsLoggingOut(true);

      const response = await fetch(
        `${BACKEND_URL}/api/auth/logout`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal keluar dari akun."
        );
      }

      // Hapus data pengguna dari state
      setUser(null);

      // Hapus data sementara verifikasi OTP jika ada
      sessionStorage.removeItem("verifyEmail");

      setShowLogoutModal(false);

      // Kembali ke halaman utama
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout Error:", error);

      // Jika server gagal dihubungi,
      // jangan menganggap cookie sudah terhapus.
      alert(
        "Gagal menghubungi server untuk keluar akun. Silakan coba kembali."
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <>
      <aside
        className={`sidebar-container ${
          collapsed ? "is-collapsed" : ""
        }`}
      >
        {/* BRAND HEADER */}

        <div className="brand-header">
          <div className="brand-wrapper">
            <div className="brand-logo">
              <img src={logo} alt="Sakuin" />
            </div>

            {!collapsed && (
              <span className="brand-title">
                Sakuin
              </span>
            )}
          </div>

          <button
            className="collapse-trigger"
            onClick={() => setCollapsed(!collapsed)}
            type="button"
            title={
              collapsed
                ? "Perluas sidebar"
                : "Ciutkan sidebar"
            }
          >
            {collapsed ? (
              <ChevronRight size={14} />
            ) : (
              <ChevronLeft size={14} />
            )}
          </button>
        </div>

        {/* NAVIGATION */}

        <nav className="nav-workspace">
          {/* MAIN MENU */}

          <div className="nav-group">
            {!collapsed && (
              <span className="group-label">
                Utama
              </span>
            )}

            {NAV_ITEMS.map((item) => (
              <NavigationItem
                key={item.id}
                item={item}
                page={page}
                collapsed={collapsed}
                onClick={handleNav}
              />
            ))}
          </div>

          {/* FEATURE MENU */}

          <div className="nav-group">
            {!collapsed && (
              <span className="group-label">
                Fitur
              </span>
            )}

            {FEATURE_ITEMS.map((item) => (
              <NavigationItem
                key={item.id}
                item={item}
                page={page}
                collapsed={collapsed}
                onClick={handleNav}
              />
            ))}
          </div>

          {/* ACCOUNT MENU */}

          <div className="nav-group">
            {!collapsed && (
              <span className="group-label">
                Akun
              </span>
            )}

            {ACCOUNT_ITEMS.map((item) => (
              <NavigationItem
                key={item.id}
                item={item}
                page={page}
                collapsed={collapsed}
                onClick={handleNav}
              />
            ))}
          </div>

          {/* THEME TOGGLE */}

          <div
            className="nav-group"
            style={{ marginTop: "auto" }}
          >
            <button
              className="nav-link"
              type="button"
              onClick={() =>
                setIsDarkMode((prev) => !prev)
              }
              title={
                isDarkMode
                  ? "Mode Terang"
                  : "Mode Gelap"
              }
            >
              <div className="icon-holder">
                {isDarkMode ? (
                  <Sun
                    size={18}
                    strokeWidth={2}
                  />
                ) : (
                  <Moon
                    size={18}
                    strokeWidth={2}
                  />
                )}
              </div>

              {!collapsed && (
                <span className="link-text">
                  {isDarkMode
                    ? "Mode Terang"
                    : "Mode Gelap"}
                </span>
              )}
            </button>
          </div>
        </nav>

        {/* ACCOUNT FOOTER */}

        <div className="account-footer">
          <div className="account-card">
            <div
              className="user-avatar"
              style={{
                overflow: "hidden",
                padding: 0,
              }}
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt="Profile"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
              ) : (
                user?.name?.charAt(0)?.toUpperCase() || "U"
              )}
            </div>

            {!collapsed && (
              <div className="account-meta">
                <span className="account-name">
                  {user?.name || "Pengguna"}
                </span>

                <span className="account-role">
                  {user?.phone && user.phone !== "-"
                    ? user.phone
                    : user?.email || "Memuat profil..."}
                </span>
              </div>
            )}

            <button
              className="action-logout"
              type="button"
              title="Log Out"
              onClick={() =>
                setShowLogoutModal(true)
              }
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* =====================================================
          LOGOUT MODAL
      ===================================================== */}

      {showLogoutModal && (
        <div className="sidebar-popup-backdrop-blur">
          <div className="sidebar-popup-modal-body">
            <div className="popup-icon-warning-wrapper">
              <AlertTriangle size={24} />
            </div>

            <div className="popup-text-content">
              <h3>Konfirmasi Keluar Akun</h3>

              <p>
                Apakah Anda yakin ingin keluar dari sesi
                Sakuin?
              </p>
            </div>

            <div className="popup-action-btn-row">
              <button
                className="popup-btn-dismiss"
                type="button"
                disabled={isLoggingOut}
                onClick={() =>
                  setShowLogoutModal(false)
                }
              >
                Batal
              </button>

              <button
                className="popup-btn-execute"
                type="button"
                disabled={isLoggingOut}
                onClick={handleConfirmLogout}
              >
                {isLoggingOut
                  ? "Memproses..."
                  : "Keluar Akun"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ======================================================
// NAVIGATION ITEM COMPONENT
// ======================================================

function NavigationItem({
  item,
  page,
  collapsed,
  onClick,
}) {
  const Icon = item.icon;

  const isActive = page === item.id;

  return (
    <button
      className={`nav-link ${
        isActive ? "is-active" : ""
      }`}
      type="button"
      onClick={() => onClick(item.id)}
      title={collapsed ? item.label : undefined}
    >
      <div className="icon-holder">
        <Icon
          size={18}
          strokeWidth={isActive ? 2.2 : 1.8}
        />
      </div>

      {!collapsed && (
        <span className="link-text">
          {item.label}
        </span>
      )}
    </button>
  );
}
