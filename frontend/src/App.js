import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import Layout from "./components/Layout";
import LoginPage        from "./pages/LoginPage";
import RegisterPage     from "./pages/RegisterPage";
import DashboardPage    from "./pages/DashboardPage";
import ProductsPage     from "./pages/ProductsPage";
import SalesPage        from "./pages/SalesPage";
import PurchasesPage    from "./pages/PurchasesPage";
import InventoryPage    from "./pages/InventoryPage";
import SuppliersPage    from "./pages/SuppliersPage";
import CustomersPage    from "./pages/CustomersPage";
import CategoriesPage   from "./pages/CategoriesPage";
import ReportsPage      from "./pages/ReportsPage";
import AIInsightsPage   from "./pages/AIInsightsPage";
import AnalyticsPage    from "./pages/AnalyticsPage";

function PrivateRoute({ children }) {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{ duration: 3500, style: { borderRadius: "12px", fontSize: "14px" } }}
          />
          <Routes>
            <Route path="/login"    element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/"
              element={
                <PrivateRoute>
                  <Layout />
                </PrivateRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard"   element={<DashboardPage />} />
              <Route path="products"    element={<ProductsPage />} />
              <Route path="inventory"   element={<InventoryPage />} />
              <Route path="sales"       element={<SalesPage />} />
              <Route path="purchases"   element={<PurchasesPage />} />
              <Route path="suppliers"   element={<SuppliersPage />} />
              <Route path="customers"   element={<CustomersPage />} />
              <Route path="categories"  element={<CategoriesPage />} />
              <Route path="ai-insights" element={<AIInsightsPage />} />
              <Route path="analytics"   element={<AnalyticsPage />} />
              <Route path="reports"     element={<ReportsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
