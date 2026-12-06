// Format currency
export const fmt = (n, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(n ?? 0);

// Format number with commas
export const fmtNum = (n) => new Intl.NumberFormat("en-US").format(n ?? 0);

// Short date
export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";

// Status badge class
export const stockBadgeClass = (status) => ({
  in_stock:    "badge-green",
  low_stock:   "badge-yellow",
  out_of_stock:"badge-red",
}[status] || "badge-blue");

// Truncate text
export const truncate = (str, n = 40) =>
  str && str.length > n ? str.slice(0, n) + "…" : str;
