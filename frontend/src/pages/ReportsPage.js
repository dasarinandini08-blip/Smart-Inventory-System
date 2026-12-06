import React, { useState } from "react";
import { ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import api from "../utils/api";
import { PageHeader, Spinner } from "../components/UI";
import { fmt, fmtNum, fmtDate, stockBadgeClass } from "../utils/format";
import toast from "react-hot-toast";

const TABS = ["inventory", "sales", "purchases"];

export default function ReportsPage() {
  const [tab,     setTab]     = useState("inventory");
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(false);
  const [start,   setStart]   = useState("");
  const [end,     setEnd]     = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (start) params.set("start", start);
      if (end)   params.set("end",   end);
      const { data: d } = await api.get(`/reports/${tab}?${params}`);
      setData(d);
    } catch { toast.error("Failed to load report"); }
    finally { setLoading(false); }
  };

  const exportCSV = () => {
    const params = new URLSearchParams({ export: "csv" });
    if (start) params.set("start", start);
    if (end)   params.set("end",   end);
    const token = localStorage.getItem("si_token");
    const url = `/api/reports/${tab}?${params}`;
    // Trigger download using fetch + blob
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `${tab}_report.csv`;
        a.click();
      });
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Reports" subtitle="Generate and export inventory, sales and purchase reports"
        actions={
          <button onClick={exportCSV} className="btn-outline">
            <ArrowDownTrayIcon className="w-4 h-4" /> Export CSV
          </button>
        }
      />

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-100 dark:border-dark-border">
        {TABS.map(t => (
          <button key={t} onClick={() => { setTab(t); setData(null); }}
            className={`px-4 py-2 text-sm font-medium border-b-2 capitalize transition-colors ${
              tab === t ? "border-primary text-primary" : "border-transparent text-gray-500 hover:text-gray-700"
            }`}>
            {t}
          </button>
        ))}
      </div>

      {/* Filters */}
      {tab !== "inventory" && (
        <div className="card py-3 flex gap-3 items-end">
          <div>
            <label className="label">From</label>
            <input type="date" className="input" value={start} onChange={e => setStart(e.target.value)} />
          </div>
          <div>
            <label className="label">To</label>
            <input type="date" className="input" value={end} onChange={e => setEnd(e.target.value)} />
          </div>
          <button onClick={load} className="btn-primary">Generate Report</button>
        </div>
      )}

      {tab === "inventory" && !data && (
        <div className="flex justify-center mt-4">
          <button onClick={load} className="btn-primary">Generate Inventory Report</button>
        </div>
      )}

      {loading && <div className="flex justify-center py-16"><Spinner /></div>}

      {/* Results */}
      {data && !loading && (
        <div className="card p-0">
          <div className="px-4 py-3 flex items-center justify-between border-b border-gray-100 dark:border-dark-border">
            <p className="text-sm text-gray-500">
              {data.count} records
              {data.total_revenue !== undefined && ` · Total: ${fmt(data.total_revenue)}`}
              {` · Generated: ${fmtDate(data.generated_at)}`}
            </p>
          </div>
          <div className="table-container">
            {tab === "inventory" && (
              <table>
                <thead><tr><th>SKU</th><th>Product</th><th>Category</th><th>Qty</th><th>Unit Price</th><th>Cost</th><th>Value</th><th>Status</th></tr></thead>
                <tbody>
                  {data.report.map(p => (
                    <tr key={p.id}>
                      <td className="font-mono text-xs">{p.sku}</td>
                      <td className="font-medium">{p.name}</td>
                      <td><span className="badge-blue">{p.category_name}</span></td>
                      <td>{fmtNum(p.quantity)}</td>
                      <td>{fmt(p.unit_price)}</td>
                      <td>{fmt(p.cost_price)}</td>
                      <td className="font-semibold">{fmt(p.inventory_value)}</td>
                      <td><span className={stockBadgeClass(p.stock_status)}>{p.stock_status.replace("_"," ")}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {tab === "sales" && (
              <table>
                <thead><tr><th>Invoice</th><th>Customer</th><th>Items</th><th>Subtotal</th><th>Tax</th><th>Total</th><th>Payment</th><th>Date</th></tr></thead>
                <tbody>
                  {data.report.map(s => (
                    <tr key={s.id}>
                      <td className="font-mono text-xs">{s.invoice_number}</td>
                      <td>{s.customer_name}</td>
                      <td>{s.items.length}</td>
                      <td>{fmt(s.subtotal)}</td>
                      <td>{fmt(s.tax)}</td>
                      <td className="font-semibold">{fmt(s.total_amount)}</td>
                      <td className="capitalize">{s.payment_method}</td>
                      <td className="text-xs">{fmtDate(s.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {tab === "purchases" && (
              <table>
                <thead><tr><th>PO #</th><th>Supplier</th><th>Status</th><th>Total</th><th>Created</th><th>Received</th></tr></thead>
                <tbody>
                  {data.report.map(p => (
                    <tr key={p.id}>
                      <td className="font-mono text-xs">{p.po_number}</td>
                      <td>{p.supplier_name}</td>
                      <td><span className={{ pending:"badge-yellow",received:"badge-green",cancelled:"badge-red" }[p.status]}>{p.status}</span></td>
                      <td className="font-semibold">{fmt(p.total_amount)}</td>
                      <td className="text-xs">{fmtDate(p.created_at)}</td>
                      <td className="text-xs">{p.received_at ? fmtDate(p.received_at) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
