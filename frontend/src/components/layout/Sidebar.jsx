
import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  Database,
  Upload,
  FileText,
  Bot,
  Settings,
  X,
  ChartNoAxesCombined,
  UserPlus,
} from "lucide-react";

import styles from "./Sidebar.module.css";

// Sidebar menu items
const menuItems = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Employees", path: "/employees", icon: Users },

  // NEW: Register Employee
  { name: "Register Employee", path: "/register-employee", icon: UserPlus },

  { name: "Bulk Operations", path: "/bulk", icon: Database },
  { name: "Bulk Upload", path: "/employee-upload", icon: Upload },
  { name: "Dynamic Forms", path: "/forms", icon: FileText },
  { name: "AI Assistant", path: "/ai-chat", icon: Bot },

  // Data Analytics
  {
    name: "Data Analytics",
    path: "/data-analytics",
    icon: ChartNoAxesCombined,
  },
];

function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {isOpen && (
        <div className={styles.overlay} onClick={onClose} />
      )}

      <aside className={`${styles.sidebar} ${isOpen ? styles.open : ""}`}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}>E</div>

          <span>
            Employee
            <span className={styles.logoAccent}>AI</span>
          </span>

          <button
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <p className={styles.menuLabel}>MAIN MENU</p>

        <nav className={styles.navigation}>
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={onClose}
                className={({ isActive }) =>
                  `${styles.navItem} ${isActive ? styles.active : ""}`
                }
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className={styles.sidebarBottom}>
          <Settings size={19} />
          <span>Settings</span>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
