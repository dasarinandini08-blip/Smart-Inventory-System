import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import {
  Bars3Icon, BellIcon, SunIcon, MoonIcon,
  MagnifyingGlassIcon, CheckIcon,
} from "@heroicons/react/24/outline";
import api from "../utils/api";

export default function Header({ onMenuToggle }) {
  const { user }       = useAuth();
  const { dark, toggle } = useTheme();
  const [notifs, setNotifs]   = useState([]);
  const [unread, setUnread]   = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    api.get("/notifications").then(({ data }) => {
      setNotifs(data.notifications || []);
      setUnread(data.unread_count  || 0);
    }).catch(() => {});
  }, []);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setShowNotifs(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const markAllRead = () => {
    api.post("/notifications/read-all").then(() => {
      setUnread(0);
      setNotifs(n => n.map(x => ({ ...x, is_read: true })));
    });
  };

  return (
    <header className="h-16 bg-white dark:bg-dark-surface border-b border-gray-100 dark:border-dark-border flex items-center px-4 gap-4 flex-shrink-0">
      {/* Menu toggle */}
      <button onClick={onMenuToggle} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-border text-gray-500 dark:text-gray-400">
        <Bars3Icon className="w-5 h-5" />
      </button>

      {/* Search */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search products, orders…"
            className="input pl-9 py-1.5 text-sm bg-gray-50 dark:bg-dark-bg"
            readOnly
          />
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2">
        {/* Dark mode toggle */}
        <button
          onClick={toggle}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-border text-gray-500 dark:text-gray-400"
        >
          {dark ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
        </button>

        {/* Notifications */}
        <div className="relative" ref={ref}>
          <button
            onClick={() => setShowNotifs(s => !s)}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-border text-gray-500 dark:text-gray-400 relative"
          >
            <BellIcon className="w-5 h-5" />
            {unread > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-danger text-white text-[9px] rounded-full flex items-center justify-center font-bold">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 top-full mt-2 w-80 card shadow-xl z-50 p-0 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-dark-border">
                <span className="font-semibold text-sm">Notifications</span>
                <button onClick={markAllRead} className="text-xs text-primary flex items-center gap-1">
                  <CheckIcon className="w-3 h-3" /> Mark all read
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-gray-50 dark:divide-dark-border">
                {notifs.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-6">No notifications</p>
                ) : notifs.map(n => (
                  <div key={n.id} className={`px-4 py-3 hover:bg-gray-50 dark:hover:bg-dark-border ${!n.is_read ? "bg-blue-50/50 dark:bg-primary/5" : ""}`}>
                    <p className="text-xs font-semibold text-gray-700 dark:text-gray-200">{n.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Avatar */}
        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm cursor-pointer">
          {user?.name?.[0]?.toUpperCase()}
        </div>
      </div>
    </header>
  );
}
