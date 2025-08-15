import Dashboard from "@/components/Dashboard";
import DriverDashboard from "@/components/dashboard/DriverDashboard";
import { useAuth } from "@/contexts/AuthContext";

const DashboardPage = () => {
  const { user } = useAuth();

  // If user is a driver, show the mobile driver dashboard
  if (user?.role === 'driver') {
    return <DriverDashboard />;
  }

  // For managers and admins, show the full dashboard
  return <Dashboard />;
};

export default DashboardPage;