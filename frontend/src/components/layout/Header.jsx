
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Menu,
  Search,
  Bell,
  UserRound,
  LogOut,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import styles from "./Header.module.css";

function Header({ onMenuClick }) {
  const [search, setSearch] = useState("");

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <button
          className={styles.menuButton}
          onClick={onMenuClick}
          type="button"
        >
          <Menu size={22} />
        </button>

        <div className={styles.searchBox}>
          <Search size={18} />

          <input
            type="text"
            placeholder="Search anything..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className={styles.right}>
        <button
          className={styles.iconButton}
          type="button"
          title="Notifications"
        >
          <Bell size={20} />
          <span className={styles.notificationDot}></span>
        </button>

        <div className={styles.profile}>
          <div className={styles.avatar}>
            <UserRound size={19} />
          </div>

          <div className={styles.profileInfo}>
            <strong>{user?.name || "Admin User"}</strong>
            <span>{user?.role || "Administrator"}</span>
          </div>
        </div>

        <button
          className={styles.logoutButton}
          type="button"
          onClick={handleLogout}
          title="Logout"
        >
          <LogOut size={17} />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
