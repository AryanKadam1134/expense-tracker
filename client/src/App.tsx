import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
  Navigate,
} from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";

import SignIn from "./pages/authentication/SignIn";
import SignUp from "./pages/authentication/SignUp";
import ResetPassword from "./pages/authentication/ResetPassword";
import ForgotPassword from "./pages/authentication/ForgotPassword";

import Dashboard from "./pages/private/Dashboard";
import AccountsPage from "./pages/private/accounts/AccountsPage";
import AccountFormPage from "./pages/private/accounts/AccountFormPage";
import TransactionsPage from "./pages/private/transactions/TransactionsPage";
import TransactionFormPage from "./pages/private/transactions/TransactionFormPage";
import CategoriesPage from "./pages/private/categories/CategoriesPage";
import CategoryFormPage from "./pages/private/categories/CategoryFormPage";
import RemindersPage from "./pages/private/reminders/RemindersPage";
import ReminderFormPage from "./pages/private/reminders/ReminderFormPage";
import BanksPage from "./pages/private/banks/BanksPage";
import BankFormPage from "./pages/private/banks/BankFormPage";
import B2BTransfersPage from "./pages/private/transfers/B2BTransfersPage";
import B2BTransferFormPage from "./pages/private/transfers/B2BTransferFormPage";
import SettingsPage from "./pages/private/settings/SettingsPage";
import ChangePasswordPage from "./pages/private/settings/ChangePasswordPage";
import SessionsPage from "./pages/private/settings/SessionsPage";

import { useAuth } from "./context/auth";

const PublicRoute = () => {
  const { isServerRunning, isAuthenticated } = useAuth();

  // ❌ If logged in → redirect to dashboard
  return isServerRunning || isAuthenticated ? (
    <Navigate to="/dashboard" replace />
  ) : (
    <Outlet />
  );
};

const ProtectedRoute = () => {
  const { isServerRunning, isAuthenticated } = useAuth();

  return isServerRunning || isAuthenticated ? (
    <Outlet />
  ) : (
    <Navigate to="/signin" replace />
  );
};

const App = () => {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />

        {/* 🔓 Public Route (only if NOT logged in) */}
        <Route element={<PublicRoute />}>
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>

        {/* 🔐 Protected Route */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />

            <Route path="/banks">
              <Route index element={<BanksPage />} />
              <Route path="add" element={<BankFormPage />} />
              <Route path=":bankId/edit" element={<BankFormPage />} />
            </Route>

            <Route path="/accounts">
              <Route index element={<AccountsPage />} />
              <Route path="add" element={<AccountFormPage />} />
              <Route path=":accountId/edit" element={<AccountFormPage />} />
            </Route>

            <Route path="/transactions">
              <Route index element={<TransactionsPage />} />
              <Route path="add" element={<TransactionFormPage />} />
              <Route
                path=":transactionId/edit"
                element={<TransactionFormPage />}
              />
            </Route>

            <Route path="/transfers">
              <Route index element={<B2BTransfersPage />} />
              <Route path="add" element={<B2BTransferFormPage />} />
              <Route
                path=":transferId/edit"
                element={<B2BTransferFormPage />}
              />
            </Route>

            <Route path="/categories">
              <Route index element={<CategoriesPage />} />
              <Route path="add" element={<CategoryFormPage />} />
              <Route path=":categoryId/edit" element={<CategoryFormPage />} />
            </Route>

            <Route path="/reminders">
              <Route index element={<RemindersPage />} />
              <Route path="add" element={<ReminderFormPage />} />
              <Route path=":reminderId/edit" element={<ReminderFormPage />} />
            </Route>

            <Route path="/settings">
              <Route index element={<SettingsPage />} />
              <Route path="password" element={<ChangePasswordPage />} />
              <Route path="sessions" element={<SessionsPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/signin" />} />
      </Routes>
    </Router>
  );
};

export default App;
