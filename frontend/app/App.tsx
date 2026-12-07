import { Navigate, Outlet, Route, Routes } from "react-router";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { PosCartProvider } from "@/context/PosCartContext";
import AccountManagementPage from "@/pages/AccountManagementPage";
import AdminDashboardPage from "@/pages/AdminDashboardPage";
import AdminSettingsPage from "@/pages/AdminSettingsPage";
import LoginPage from "@/pages/LoginPage";
import { ROUTES } from "@/lib/routes";
import CashierLandingPage from "@/pages/pos/CashierLandingPage";
import InventoryViewPlaceholderPage from "@/pages/pos/InventoryViewPlaceholderPage";
import NewTransactionPage from "@/pages/pos/NewTransactionPage";
import PaymentPage from "@/pages/pos/PaymentPage";
import TransactionHistoryPage from "@/pages/pos/TransactionHistoryPage";
import TransactionSuccessPage from "@/pages/pos/TransactionSuccessPage";

/**
 * Declares the application's routes.
 *
 * @returns The route tree.
 */
function App(): React.JSX.Element {
  return (
    <Routes>
      <Route path={ROUTES.login} element={<LoginPage />} />
      <Route
        path={ROUTES.adminDashboard}
        element={
          <ProtectedRoute requiredRole="administrator">
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={ROUTES.adminAccounts}
        element={
          <ProtectedRoute requiredRole="administrator">
            <AccountManagementPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={ROUTES.adminSettings}
        element={
          <ProtectedRoute requiredRole="administrator">
            <AdminSettingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        element={
          <PosCartProvider>
            <Outlet />
          </PosCartProvider>
        }
      >
        <Route
          path={ROUTES.cashierHome}
          element={
            <ProtectedRoute requiredRole="cashier_pharmacist">
              <CashierLandingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.cashierInventory}
          element={
            <ProtectedRoute requiredRole="cashier_pharmacist">
              <InventoryViewPlaceholderPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.newTransaction}
          element={
            <ProtectedRoute allowedRoles={["cashier_pharmacist", "administrator"]}>
              <NewTransactionPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.payment}
          element={
            <ProtectedRoute allowedRoles={["cashier_pharmacist", "administrator"]}>
              <PaymentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.transactionSuccess}
          element={
            <ProtectedRoute allowedRoles={["cashier_pharmacist", "administrator"]}>
              <TransactionSuccessPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.transactionHistory}
          element={
            <ProtectedRoute allowedRoles={["cashier_pharmacist", "administrator"]}>
              <TransactionHistoryPage />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to={ROUTES.login} replace />} />
    </Routes>
  );
}

export default App;
