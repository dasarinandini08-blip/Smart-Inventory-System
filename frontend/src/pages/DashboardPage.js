import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CubeIcon, CurrencyDollarIcon, ExclamationTriangleIcon,
  ShoppingCartIcon, XCircleIcon, ArrowTrendingUpIcon,
  UserGroupIcon, SparklesIcon,
} from "@heroicons/react/24/outline";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  LineElement, PointElement, Title, Tooltip, Legend, ArcElement, Filler,
} from "chart.js";
import { Bar, Line, Doughnut } from "react-chartjs-2";
import api from "../utils/api";
import { StatCard, Spinner, AlertBanner } from "../components/UI";
import { fmt, fmtNum } from "../utils/format";

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement,
  Title, Tooltip, Legend, ArcElement, Filler);

const CHART_OPTS = {
  responsive: true,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { display: false }, ticks: { font: { size: 11 } } },
    y: { grid: { color: "rgba(0,0,0,.05)" }, ticks: { font: { size: 11 } } },
  },
};

export default function DashboardPage() {
  const [dash,    setDash]    = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [insights,setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/dashboard"),
      api.get(`/sales/analytics/monthly?year=${new Date().getFullYear()}`),
      api.get("/ai/insights"),
    ]).then(([d, m, ai]) => {
      setDash(d.data);
      setMonthly(m.data);
      setInsights(ai.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Spinner size="lg" />
    </div>
  );

  const months  = monthly ? Object.keys(monthly.monthly) : [];
  const revenue = monthly ? months.map(m => monthly.monthly[m].revenue) : [];

  const chartData = {
    labels: months,
    datasets: [{
      label: "Revenue",
      data: revenue,
      backgroundColor: "rgba(59,130,212,0.25)",
      borderColor: "#3b82d4",
      borderWidth: 2,
      fill: true,
      tension: 0.4,
      pointRadius: 4,
    }],
  };

  return (
    <div className="space-y-6">
      {/* Page title */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="text-sm text-gray-400 mt-1">Welcome back — here's what's happening today.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={CubeIcon}              label="Total Products"    value={fmtNum(dash?.total_products)} color="blue" />
        <StatCard icon={CurrencyDollarIcon}    label="Inventory Value"   value={fmt(dash?.inventory_value)}  color="green" />
        <StatCard icon={ExclamationTriangleIcon} label="Low Stock Items" value={fmtNum(dash?.low_stock_count)} color="yellow" />
        <StatCard icon={XCircleIcon}           label="Out of Stock"      value={fmtNum(dash?.out_of_stock_count)} color="red" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={ShoppingCartIcon}   label="Monthly Sales"    value={fmt(dash?.monthly_revenue)}     color="purple" />
        <StatCard icon={ArrowTrendingUpIcon} label="Orders This Month" value={fmtNum(dash?.monthly_sales_count)} color="blue" />
        <StatCard icon={UserGroupIcon}      label="Total Customers"  value={fmtNum(dash?.total_customers)}  color="green" />
      </div>

      {/* AI Alerts */}
      {insights?.insights?.length > 0 && (
        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <SparklesIcon className="w-5 h-5 text-secondary" />
            <h2 className="font-semibold text-gray-900 dark:text-white">AI Alerts</h2>
          </div>
          <div className="space-y-2">
            {insights.insights.map((ins, i) => (
              <AlertBanner key={i}
                type={ins.type === "critical" ? "danger" : ins.type === "warning" ? "warning" : "info"}
                title={ins.title}
                message={ins.action}
              />
            ))}
          </div>
          <Link to="/ai-insights" className="text-xs text-primary mt-3 inline-block">View full AI report →</Link>
        </div>
      )}

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Monthly Revenue Line Chart */}
        <div className="card lg:col-span-2">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Monthly Revenue {monthly?.year}</h2>
          <Line data={chartData} options={CHART_OPTS} height={90} />
        </div>

        {/* Top Products */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Top Products (30d)</h2>
          <div className="space-y-3">
            {(dash?.top_products || []).map((p, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-bold">{i+1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{p.name}</p>
                  <p className="text-xs text-gray-400">{fmtNum(p.units_sold)} units · {fmt(p.revenue)}</p>
                </div>
              </div>
            ))}
            {(!dash?.top_products?.length) && <p className="text-sm text-gray-400 text-center py-4">No sales data yet</p>}
          </div>
        </div>
      </div>

      {/* Recent notifications */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Recent Alerts</h2>
        <div className="divide-y divide-gray-50 dark:divide-dark-border">
          {(dash?.recent_notifications || []).slice(0, 5).map(n => (
            <div key={n.id} className="py-3 flex items-start gap-3">
              <span className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${
                n.type === "out_of_stock" ? "bg-danger" :
                n.type === "low_stock"   ? "bg-warning" : "bg-primary"
              }`} />
              <div>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{n.title}</p>
                <p className="text-xs text-gray-400 mt-0.5">{n.message}</p>
              </div>
            </div>
          ))}
          {!dash?.recent_notifications?.length && <p className="text-sm text-gray-400 py-4 text-center">No alerts</p>}
        </div>
      </div>
    </div>
  );
}
