import React, { useEffect, useState } from "react";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  LineElement, PointElement, Title, Tooltip, Legend, ArcElement, Filler,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import api from "../utils/api";
import { Spinner, PageHeader } from "../components/UI";
import { fmt } from "../utils/format";

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement,
  Title, Tooltip, Legend, ArcElement, Filler);

const BAR_OPTS = {
  responsive: true,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { display: false } },
    y: { grid: { color: "rgba(0,0,0,.05)" } },
  },
};

export default function AnalyticsPage() {
  const [monthly, setMonthly] = useState(null);
  const [seasonal,setSeasonal] = useState(null);
  const [moving,  setMoving]  = useState(null);
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);
  const year = new Date().getFullYear();

  useEffect(() => {
    Promise.all([
      api.get(`/sales/analytics/monthly?year=${year}`),
      api.get("/ai/seasonal-trends"),
      api.get("/ai/moving-analysis"),
      api.get("/products/stats/summary"),
    ]).then(([m, s, mov, st]) => {
      setMonthly(m.data);
      setSeasonal(s.data);
      setMoving(mov.data);
      setStats(st.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;

  const months = monthly ? Object.keys(monthly.monthly) : [];
  const revenue = months.map(m => monthly.monthly[m].revenue);
  const orders  = months.map(m => monthly.monthly[m].count);

  const revenueData = {
    labels: months,
    datasets: [{
      label: "Revenue", data: revenue,
      backgroundColor: "rgba(59,130,212,0.3)", borderColor: "#3b82d4",
      borderWidth: 2, fill: true, tension: 0.4,
    }],
  };

  const ordersData = {
    labels: months,
    datasets: [{
      label: "Orders", data: orders,
      backgroundColor: "rgba(124,92,216,0.7)", borderRadius: 6,
    }],
  };

  const seasonalData = seasonal ? {
    labels: seasonal.labels,
    datasets: [{
      label: "Avg Demand", data: seasonal.avg_demand,
      backgroundColor: "rgba(16,185,129,0.3)", borderColor: "#10b981",
      borderWidth: 2, fill: true, tension: 0.4,
    }],
  } : null;

  // Category distribution (doughnut)
  const topFast = (moving?.fast_moving || []).slice(0, 5);
  const doughnutData = {
    labels: topFast.map(p => p.name),
    datasets: [{
      data: topFast.map(p => p.units_sold_90d),
      backgroundColor: ["#3b82d4","#7c5cd8","#10b981","#f59e0b","#ef4444"],
      borderWidth: 0,
    }],
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" subtitle={`Sales performance and inventory analysis for ${year}`} />

      {/* Summary row */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Products",  value: stats.total_products },
            { label: "Low Stock",       value: stats.low_stock },
            { label: "Out of Stock",    value: stats.out_of_stock },
            { label: "Inventory Value", value: fmt(stats.inventory_value) },
          ].map(s => (
            <div key={s.label} className="card text-center py-4">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{s.value}</p>
              <p className="text-xs text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Revenue chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Revenue Trend {year}</h2>
          <Line data={revenueData} options={BAR_OPTS} height={100} />
        </div>
        <div className="card">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Monthly Orders {year}</h2>
          <Bar data={ordersData} options={BAR_OPTS} height={100} />
        </div>
      </div>

      {/* Seasonal + Top products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {seasonalData && (
          <div className="card">
            <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Seasonal Demand Trends</h2>
            <Line data={seasonalData} options={BAR_OPTS} height={100} />
          </div>
        )}
        <div className="card">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Top 5 Fast-Moving Products (90d)</h2>
          {topFast.length > 0
            ? <Doughnut data={doughnutData} options={{ responsive: true, plugins: { legend: { position: "bottom", labels: { font: { size: 11 } } } } }} />
            : <p className="text-sm text-gray-400 text-center py-8">No sales data yet</p>
          }
        </div>
      </div>

      {/* Fast / Slow table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="font-semibold text-success mb-3">Fast-Moving Products</h2>
          <div className="space-y-2">
            {(moving?.fast_moving || []).slice(0,8).map(p => (
              <div key={p.id} className="flex justify-between items-center">
                <span className="text-sm truncate flex-1">{p.name}</span>
                <span className="badge-green ml-2">{p.units_sold_90d} units</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h2 className="font-semibold text-danger mb-3">Slow-Moving Products</h2>
          <div className="space-y-2">
            {(moving?.slow_moving || []).slice(0,8).map(p => (
              <div key={p.id} className="flex justify-between items-center">
                <span className="text-sm truncate flex-1">{p.name}</span>
                <span className="badge-red ml-2">{p.units_sold_90d} units</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
