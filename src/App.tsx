import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import AppLayout from "@/components/layout/AppLayout";
import Auth from "@/pages/Auth";
import Dashboard from "@/pages/Dashboard";
import Employees from "@/pages/Employees";
import Teams from "@/pages/Teams";
import Tasks from "@/pages/Tasks";
import Attendance from "@/pages/Attendance";
import Leaves from "@/pages/Leaves";
import Performance from "@/pages/Performance";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();

function AuthRoute() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return <Auth />;
}

function ProtectedPage({ children }: { children: React.ReactNode }) {
  return <AppLayout>{children}</AppLayout>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/auth" element={<AuthRoute />} />
            <Route path="/dashboard" element={<ProtectedPage><Dashboard /></ProtectedPage>} />
            <Route path="/employees" element={<ProtectedPage><Employees /></ProtectedPage>} />
            <Route path="/teams" element={<ProtectedPage><Teams /></ProtectedPage>} />
            <Route path="/tasks" element={<ProtectedPage><Tasks /></ProtectedPage>} />
            <Route path="/attendance" element={<ProtectedPage><Attendance /></ProtectedPage>} />
            <Route path="/leaves" element={<ProtectedPage><Leaves /></ProtectedPage>} />
            <Route path="/performance" element={<ProtectedPage><Performance /></ProtectedPage>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
