import React from "react";

// StatCard – dashboard KPI tile
export function StatCard({ icon: Icon, label, value, sub, color = "blue", trend }) {
  const colors = {
    blue:   "bg-primary/10 text-primary",
    green:  "bg-success/10 text-success",
    yellow: "bg-warning/10 text-warning",
    red:    "bg-danger/10  text-danger",
    purple: "bg-secondary/10 text-secondary",
  };
  return (
    <div className="stat-card">
      <div className={`stat-icon ${colors[color]}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide font-medium">{label}</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
        {trend !== undefined && (
          <span className={`text-xs font-medium ${trend >= 0 ? "text-success" : "text-danger"}`}>
            {trend >= 0 ? "▲" : "▼"} {Math.abs(trend)}%
          </span>
        )}
      </div>
    </div>
  );
}

// Modal wrapper
export function Modal({ open, onClose, title, children, size = "md" }) {
  if (!open) return null;
  const widths = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal ${widths[size]} w-full`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-dark-border">
          <h3 className="font-semibold text-gray-900 dark:text-white">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 dark:hover:text-white text-xl leading-none">×</button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

// Spinner
export function Spinner({ size = "md" }) {
  const s = { sm: "w-4 h-4", md: "w-8 h-8", lg: "w-12 h-12" }[size];
  return (
    <div className={`${s} border-2 border-primary border-t-transparent rounded-full animate-spin`} />
  );
}

// Page header
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

// Pagination
export function Pagination({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 mt-4">
      <button onClick={() => onPage(page - 1)} disabled={page === 1} className="btn-outline px-3 py-1 text-xs disabled:opacity-30">← Prev</button>
      {Array.from({ length: Math.min(pages, 7) }, (_, i) => {
        const p = i + 1;
        return (
          <button key={p} onClick={() => onPage(p)} className={`w-8 h-8 rounded-lg text-xs font-medium ${p === page ? "bg-primary text-white" : "btn-outline"}`}>
            {p}
          </button>
        );
      })}
      <button onClick={() => onPage(page + 1)} disabled={page === pages} className="btn-outline px-3 py-1 text-xs disabled:opacity-30">Next →</button>
    </div>
  );
}

// Empty state
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {Icon && <Icon className="w-12 h-12 text-gray-300 mb-4" />}
      <h3 className="text-base font-semibold text-gray-600 dark:text-gray-300">{title}</h3>
      {description && <p className="text-sm text-gray-400 mt-1">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// Alert banner
export function AlertBanner({ type = "info", title, message }) {
  const styles = {
    info:    "bg-blue-50  dark:bg-primary/10  border-primary/30  text-primary",
    warning: "bg-yellow-50 dark:bg-warning/10 border-warning/30  text-warning",
    danger:  "bg-red-50   dark:bg-danger/10   border-danger/30   text-danger",
    success: "bg-green-50 dark:bg-success/10  border-success/30  text-success",
  };
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm ${styles[type]}`}>
      {title && <p className="font-semibold">{title}</p>}
      {message && <p className="mt-0.5 opacity-80">{message}</p>}
    </div>
  );
}
