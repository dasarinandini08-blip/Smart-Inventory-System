import React, { useEffect, useState } from "react";
import { SparklesIcon, ArrowPathIcon } from "@heroicons/react/24/outline";
import api from "../utils/api";
import { Spinner, PageHeader, AlertBanner } from "../components/UI";
import { fmtNum, fmt } from "../utils/format";
import toast from "react-hot-toast";

export default function AIInsightsPage() {
  const [insights,   setInsights]    = useState(null);
  const [recs,       setRecs]        = useState([]);
  const [moving,     setMoving]      = useState(null);
  const [seasonal,   setSeasonal]    = useState(null);
  const [loading,    setLoading]     = useState(true);
  const [training,   setTraining]    = useState(false);
  const [tab,        setTab]         = useState("overview");

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get("/ai/insights"),
      api.get("/ai/recommendations"),
      api.get("/ai/moving-analysis"),
    ]).then(([ins, r, mov]) => {
      setInsights(ins.data);
      setRecs(r.data.recommendations || []);
      setMoving(mov.data);
    }).catch(() => toast.error("Failed to load AI data"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const trainModel = async () => {
    setTraining(true);
    try {
      const { data } = await api.post("/ai/train");
      toast.success(`Model trained! MAE: ${data.mae}, R²: ${data.r2_score}`);
      load();
    } catch { toast.error("Training failed"); }
    finally { setTraining(false); }
  };

  const tabs = ["overview", "recommendations", "moving_analysis"];

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Insights"
        subtitle="Machine learning-powered inventory intelligence"
        actions={
          <button onClick={trainModel} className="btn-secondary" disabled={training}>
            {training ? <><Spinner size="sm" /> Training…</> : <><ArrowPathIcon className="w-4 h-4" /> Retrain Model</>}
          </button>
        }
      />

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-100 dark:border-dark-border pb-0">
        {tabs.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors capitalize ${
              tab === t
                ? "border-primary text-primary"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            }`}>
            {t.replace("_", " ")}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : (
        <>
          {/* ── Overview ── */}
          {tab === "overview" && (
            <div className="space-y-4">
              {/* Summary cards */}
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: "Out of Stock", value: insights?.summary?.out_of_stock || 0, color: "text-danger" },
                  { label: "Low Stock",    value: insights?.summary?.low_stock    || 0, color: "text-warning" },
                  { label: "Overstock",    value: insights?.summary?.overstock    || 0, color: "text-primary" },
                ].map(s => (
                  <div key={s.label} className="card text-center">
                    <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{s.label}</p>
                  </div>
                ))}
              </div>

              {/* AI insights list */}
              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <SparklesIcon className="w-5 h-5 text-secondary" />
                  <h2 className="font-semibold text-gray-900 dark:text-white">AI-Generated Insights</h2>
                </div>
                {(!insights?.insights?.length) ? (
                  <p className="text-sm text-gray-400 text-center py-6">No critical insights at this time.</p>
                ) : (
                  <div className="space-y-3">
                    {insights.insights.map((ins, i) => (
                      <div key={i} className="rounded-xl border p-4 space-y-2" style={{
                        borderColor: ins.type === "critical" ? "#ef4444" : ins.type === "warning" ? "#f59e0b" : "#3b82d4",
                        backgroundColor: ins.type === "critical" ? "#fef2f2" : ins.type === "warning" ? "#fffbeb" : "#eff6ff",
                      }}>
                        <p className="font-semibold text-sm text-gray-800">{ins.title}</p>
                        <p className="text-xs text-gray-500 italic">{ins.action}</p>
                        <ul className="text-xs text-gray-600 space-y-0.5 ml-3 list-disc">
                          {ins.detail.slice(0, 5).map((d, j) => <li key={j}>{d}</li>)}
                          {ins.detail.length > 5 && <li className="text-gray-400">+{ins.detail.length - 5} more…</li>}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Recommendations ── */}
          {tab === "recommendations" && (
            <div className="card p-0">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th><th>SKU</th><th>Current Stock</th><th>Reorder Level</th>
                      <th>Status</th><th>Predicted Demand (30d)</th><th>Recommended Order</th>
                      <th>Confidence</th><th>Supplier</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recs.map(r => (
                      <tr key={r.product_id}>
                        <td className="font-medium">{r.product_name}</td>
                        <td className="font-mono text-xs">{r.sku}</td>
                        <td className="font-semibold">{r.current_stock}</td>
                        <td>{r.reorder_level}</td>
                        <td>
                          <span className={{
                            out_of_stock: "badge-red", low_stock: "badge-yellow", in_stock: "badge-green",
                          }[r.stock_status]}>{r.stock_status.replace("_"," ")}</span>
                        </td>
                        <td>{r.predicted_demand}</td>
                        <td className="font-bold text-primary">{r.recommended_qty}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-gray-200 dark:bg-dark-border rounded-full h-1.5">
                              <div className="bg-primary rounded-full h-1.5" style={{ width: `${r.confidence * 100}%` }} />
                            </div>
                            <span className="text-xs text-gray-500">{Math.round(r.confidence * 100)}%</span>
                          </div>
                        </td>
                        <td className="text-xs">{r.supplier_name || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Moving Analysis ── */}
          {tab === "moving_analysis" && moving && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {[
                { key: "fast_moving",  label: "Fast-Moving",  color: "text-success", badge: "badge-green" },
                { key: "normal",       label: "Normal",       color: "text-primary", badge: "badge-blue"  },
                { key: "slow_moving",  label: "Slow-Moving",  color: "text-danger",  badge: "badge-red"   },
              ].map(({ key, label, color, badge }) => (
                <div key={key} className="card">
                  <h3 className={`font-semibold mb-3 ${color}`}>{label} Products</h3>
                  <p className="text-xs text-gray-400 mb-3">Last 90 days (threshold: {Math.round(moving.thresholds?.[key === "fast_moving" ? "fast" : "slow"] || 0)} units)</p>
                  <div className="space-y-2">
                    {(moving[key] || []).slice(0, 8).map(p => (
                      <div key={p.id} className="flex items-center justify-between">
                        <span className="text-sm text-gray-700 dark:text-gray-300 truncate flex-1">{p.name}</span>
                        <span className={`${badge} ml-2`}>{p.units_sold_90d}</span>
                      </div>
                    ))}
                    {!moving[key]?.length && <p className="text-sm text-gray-400 text-center py-3">None</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
