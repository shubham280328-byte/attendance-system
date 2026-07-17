import { Switch, Route, Redirect } from "wouter";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Students from "@/pages/students";
import StudentNew from "@/pages/students/new";
import StudentEdit from "@/pages/students/edit";
import StudentDetail from "@/pages/students/detail";
import Attendance from "@/pages/attendance";
import AttendanceHistory from "@/pages/attendance/history";
import Reports from "@/pages/reports";
import NotFound from "@/pages/not-found";
import { AppShell } from "@/components/layout/Shell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient();

function ProtectedRoutes() {
  return (
    <ProtectedRoute>
      <AppShell>
        <Switch>
          <Route path="/dashboard" component={Dashboard} />
          <Route path="/students" component={Students} />
          <Route path="/students/new" component={StudentNew} />
          <Route path="/students/:id" component={StudentDetail} />
          <Route path="/students/:id/edit" component={StudentEdit} />
          <Route path="/attendance" component={Attendance} />
          <Route path="/attendance/history" component={AttendanceHistory} />
          <Route path="/reports" component={Reports} />
          <Route component={NotFound} />
        </Switch>
      </AppShell>
    </ProtectedRoute>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/">
        <Redirect to="/dashboard" />
      </Route>
      <Route path="/:rest*">
        <ProtectedRoutes />
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;