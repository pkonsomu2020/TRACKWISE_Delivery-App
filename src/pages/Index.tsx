import { Navigate } from "react-router-dom";

const Index = () => {
  // Redirect to landing page for now
  return <Navigate to="/" replace />;
};

export default Index;