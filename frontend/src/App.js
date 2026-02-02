import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "./components/ui/sonner";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import DashboardPage from "./pages/DashboardPage";
import NewTake5Page from "./pages/NewTake5Page";
import Take5DetailPage from "./pages/Take5DetailPage";
import WorkplacesPage from "./pages/WorkplacesPage";
import SupervisorDashboard from "./pages/SupervisorDashboard";
import ProfilePage from "./pages/ProfilePage";
import EmployeeProfilePage from "./pages/EmployeeProfilePage";
import PreStartPage from "./pages/PreStartPage";
import PreStartDetailPage from "./pages/PreStartDetailPage";
import HazardObservationPage from "./pages/HazardObservationPage";
import HistoryPage from "./pages/HistoryPage";
import SettingsPage from "./pages/SettingsPage";
import HelpPage from "./pages/HelpPage";
import "./App.css";

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }
  
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
};

const RoleBasedRedirect = () => {
  const { user } = useAuth();
  if (user?.role === 'supervisor') {
    return <Navigate to="/supervisor" replace />;
  }
  return <Navigate to="/dashboard" replace />;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<ProtectedRoute><RoleBasedRedirect /></ProtectedRoute>} />
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
          <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
          <Route path="/reset-password" element={<PublicRoute><ResetPasswordPage /></PublicRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/supervisor" element={<ProtectedRoute><SupervisorDashboard /></ProtectedRoute>} />
          <Route path="/take5/new" element={<ProtectedRoute><NewTake5Page /></ProtectedRoute>} />
          <Route path="/take5/:id" element={<ProtectedRoute><Take5DetailPage /></ProtectedRoute>} />
          <Route path="/prestart/new" element={<ProtectedRoute><PreStartPage /></ProtectedRoute>} />
          <Route path="/prestart/:id" element={<ProtectedRoute><PreStartDetailPage /></ProtectedRoute>} />
          <Route path="/hazard/new" element={<ProtectedRoute><HazardObservationPage /></ProtectedRoute>} />
          <Route path="/workplaces" element={<ProtectedRoute><WorkplacesPage /></ProtectedRoute>} />
          <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
          <Route path="/help" element={<ProtectedRoute><HelpPage /></ProtectedRoute>} />
          <Route path="/employee/:id" element={<ProtectedRoute><EmployeeProfilePage /></ProtectedRoute>} />
        </Routes>
        <Toaster position="top-right" richColors />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
