import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { LoadingState } from "./components/common/ui";
import { AuthPage } from "./pages/AuthPage";
import { Dashboard } from "./pages/Dashboard";
import { Crops } from "./pages/Crops";
import { CropDetail } from "./pages/CropDetail";
import { Scan } from "./pages/Scan";
import { DetectionResult } from "./pages/DetectionResult";
import { History } from "./pages/History";
import { CropHistory } from "./pages/CropHistory";
import { Alerts } from "./pages/Alerts";
import { Profile } from "./pages/Profile";
import { ProtectedRoute, PublicOnlyRoute } from "./routes/Guards";
import { useAuth } from "./context/AuthContext";
import { VerifyEmail } from "./pages/VerifyEmail";

function HomeRedirect() {
  const { loading, isAuthenticated } = useAuth();
  if (loading)
    return (
      <div className="grid min-h-screen place-items-center bg-earth p-5">
        <div className="w-full max-w-md">
          <LoadingState label="Opening your workspace…" />
        </div>
      </div>
    );
  return <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />;
}

function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-earth p-5">
      <div className="max-w-md text-center">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-field-700">
          SCHPAS
        </p>
        <h1 className="mt-3 text-3xl font-bold text-ink">
          This page isn't in your field view
        </h1>
        <p className="mt-2 text-sm text-muted">
          The link may be incorrect, or the page has moved.
        </p>
        <a
          href="/dashboard"
          className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-field-700 px-5 font-semibold text-white"
        >
          Return to dashboard
        </a>
      </div>
    </main>
  );
}

function ProtectedLayout() {
  return <AppShell />;
}
function PublicLayout() {
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route element={<PublicOnlyRoute />}>
        <Route element={<PublicLayout />}>
          <Route path="/login" element={<AuthPage mode="login" />} />

          <Route path="/register" element={<AuthPage mode="register" />} />

          <Route path="/verify-email" element={<VerifyEmail />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<ProtectedLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/crops" element={<Crops />} />
          <Route path="/crops/:cropId" element={<CropDetail />} />
          <Route path="/scan" element={<Scan />} />
          <Route path="/detection/:detectionId" element={<DetectionResult />} />
          <Route path="/history" element={<History />} />
          <Route path="/history/crop/:cropId" element={<CropHistory />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
