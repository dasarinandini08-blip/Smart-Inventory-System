import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  HomeIcon, CubeIcon, ShoppingCartIcon, TruckIcon,
  UserGroupIcon, TagIcon, ChartBarIcon, SparklesIcon,
  DocumentChartBarIcon, ArrowLeftOnRectangleIcon,
  BuildingStorefrontIcon, ClipboardDocumentListIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

const navItems = [
  { to: "/dashboard",   label: "Dashboard",   icon: HomeIcon },
  { to: "/products",    label: "Products",    icon: CubeIcon },
  { to: "/inventory",   label: "Inventory",   icon: ClipboardDocumentListIcon },
  { to: "/sales",       label: "Sales",       icon: ShoppingCartIcon },
  { to: "/purchases",   label: "Purchases",   icon: TruckIcon },
  { to: "/suppliers",   label: "Suppliers",   icon: BuildingStorefrontIcon },
  { to: "/customers",   label: "Customers",   icon: UserGroupIcon },
  { to: "/categories",  label: "Categories",  icon: TagIcon },
  { to: "/ai-insights", label: "AI Insights", icon: SparklesIcon },
  { to: "/analytics",   label: "Analytics",   icon: ChartBarIcon },
  { to: "/reports",     label: "Reports",     icon: DocumentChartBarIcon },
];

export default function Sidebar({ open, setOpen }) {
  const { user, logout } = useAuth();
  const navigate         = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-20 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`
          fixed lg:relative inset-y-0 left-0 z-30
          w-64 bg-white dark:bg-dark-surface border-r border-gray-100 dark:border-dark-border
          flex flex-col transition-transform duration-300
          ${open ? "translate-x-0" : "-translate-x-full lg:translate-x-0 lg:w-16"}
        `}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-100 dark:border-dark-border">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
            <CubeIcon className="w-5 h-5 text-white" />
          </div>
          {open && (
            <span className="font-bold text-lg text-gray-900 dark:text-white tracking-tight">
              SmartInv
            </span>
          )}
          <button
            className="ml-auto lg:hidden text-gray-400 hover:text-gray-700 dark:hover:text-white"
            onClick={() => setOpen(false)}
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""} ${!open ? "justify-center px-2" : ""}`
              }
              title={!open ? label : undefined}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {open && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User section */}
        <div className="p-3 border-t border-gray-100 dark:border-dark-border">
          {open && user && (
            <div className="flex items-center gap-3 px-2 py-2 mb-2">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm">
                {user.name?.[0]?.toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-semibold text-gray-800 dark:text-white truncate">{user.name}</p>
                <p className="text-xs text-gray-400 capitalize">{user.role}</p>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className={`sidebar-link w-full text-danger hover:bg-danger/10 ${!open ? "justify-center px-2" : ""}`}
            title={!open ? "Logout" : undefined}
          >
            <ArrowLeftOnRectangleIcon className="w-5 h-5" />
            {open && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
