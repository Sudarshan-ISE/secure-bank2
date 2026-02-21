import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Shield, ArrowLeft } from "lucide-react";

const NotFound = () => (
  <div className="min-h-screen flex items-center justify-center bg-background banking-bg p-4">
    <div className="text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl gradient-primary mb-6 shadow-lg">
        <Shield className="w-8 h-8 text-primary-foreground" />
      </div>
      <h1 className="text-6xl font-bold text-primary mb-2">404</h1>
      <p className="text-xl font-semibold mb-2">Page Not Found</p>
      <p className="text-muted-foreground mb-8">The page you're looking for doesn't exist or has been moved.</p>
      <Button className="gradient-primary text-primary-foreground shadow-lg" asChild>
        <Link to="/"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Home</Link>
      </Button>
    </div>
  </div>
);

export default NotFound;
