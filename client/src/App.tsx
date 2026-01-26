import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt";
import LoginPage from "@/pages/LoginPage";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import CoachDashboard from "@/pages/coach/CoachDashboard";
import CoachSettings from "@/pages/coach/CoachSettings";
import WorkoutBuilder from "@/pages/coach/WorkoutBuilder";
import MealBuilder from "@/pages/coach/MealBuilder";
import TraineeDetail from "@/pages/coach/TraineeDetail";
import WorkoutTemplates from "@/pages/coach/WorkoutTemplates";
import MealTemplates from "@/pages/coach/MealTemplates";
import TraineeDashboard from "@/pages/trainee/TraineeDashboard";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ 
  component: Component, 
  allowedRoles 
}: { 
  component: React.ComponentType; 
  allowedRoles: string[];
}) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="h-12 w-12 rounded-full gradient-iraqi animate-pulse mx-auto mb-4" />
          <p className="text-muted-foreground">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/" />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Redirect to="/" />;
  }

  return <Component />;
}

function Router() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="h-12 w-12 rounded-full gradient-iraqi animate-pulse mx-auto mb-4" />
          <p className="text-muted-foreground">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/">
        {user ? (
          user.role === 'admin' ? <Redirect to="/admin" /> :
          user.role === 'coach' ? <Redirect to="/coach" /> :
          <Redirect to="/trainee" />
        ) : (
          <LoginPage />
        )}
      </Route>
      <Route path="/admin">
        <ProtectedRoute component={AdminDashboard} allowedRoles={['admin']} />
      </Route>
      <Route path="/coach">
        <ProtectedRoute component={CoachDashboard} allowedRoles={['coach']} />
      </Route>
      <Route path="/coach/settings">
        <ProtectedRoute component={CoachSettings} allowedRoles={['coach']} />
      </Route>
      <Route path="/coach/workouts">
        <ProtectedRoute component={WorkoutBuilder} allowedRoles={['coach']} />
      </Route>
      <Route path="/coach/meals">
        <ProtectedRoute component={MealBuilder} allowedRoles={['coach']} />
      </Route>
      <Route path="/coach/trainee/:id">
        <ProtectedRoute component={TraineeDetail} allowedRoles={['coach']} />
      </Route>
      <Route path="/coach/templates">
        <ProtectedRoute component={WorkoutTemplates} allowedRoles={['coach']} />
      </Route>
      <Route path="/coach/meal-templates">
        <ProtectedRoute component={MealTemplates} allowedRoles={['coach']} />
      </Route>
      <Route path="/coach/workout-builder">
        <ProtectedRoute component={WorkoutBuilder} allowedRoles={['coach']} />
      </Route>
      <Route path="/coach/meal-builder">
        <ProtectedRoute component={MealBuilder} allowedRoles={['coach']} />
      </Route>
      <Route path="/trainee">
        <ProtectedRoute component={TraineeDashboard} allowedRoles={['trainee']} />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Router />
          <PWAInstallPrompt />
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
