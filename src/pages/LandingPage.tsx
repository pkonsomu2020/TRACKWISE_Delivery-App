import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Link, Navigate } from "react-router-dom";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useAuth } from "@/contexts/AuthContext";
import { 
  MapPin, 
  Truck, 
  BarChart3, 
  Clock, 
  Fuel, 
  TrendingUp,
  Shield,
  Zap,
  Users,
  ChevronRight,
  Star,
  CheckCircle,
  ArrowRight
} from "lucide-react";

const LandingPage = () => {
  const [isVisible, setIsVisible] = useState(false);
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    setIsVisible(true);
  }, []);

  // Redirect authenticated users to dashboard
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary-glow rounded-xl flex items-center justify-center animate-glow mx-auto mb-4">
            <MapPin className="w-6 h-6 text-primary-foreground" />
          </div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const features = [
    {
      icon: <MapPin className="w-8 h-8" />,
      title: "Real-Time GPS Tracking",
      description: "Monitor all delivery vehicles and LPG cylinders with live location updates and status indicators.",
      delay: "delay-100"
    },
    {
      icon: <TrendingUp className="w-8 h-8" />,
      title: "Route Optimization",
      description: "AI-powered route planning that reduces fuel costs and improves delivery times by up to 25%.",
      delay: "delay-200"
    },
    {
      icon: <Shield className="w-8 h-8" />,
      title: "Predictive Maintenance", 
      description: "Machine learning alerts prevent breakdowns and reduce maintenance costs by scheduling repairs proactively.",
      delay: "delay-300"
    },
    {
      icon: <BarChart3 className="w-8 h-8" />,
      title: "Advanced Analytics",
      description: "Comprehensive dashboards with KPIs, performance metrics, and actionable insights for data-driven decisions.",
      delay: "delay-500"
    }
  ];

  const stats = [
    { number: "25%", label: "Fuel Cost Reduction", icon: <Fuel className="w-6 h-6" /> },
    { number: "94.2%", label: "On-Time Delivery Rate", icon: <Clock className="w-6 h-6" /> },
    { number: "30%", label: "Maintenance Cost Savings", icon: <Shield className="w-6 h-6" /> },
    { number: "24/7", label: "Real-Time Monitoring", icon: <Zap className="w-6 h-6" /> }
  ];

  const testimonials = [
    {
      name: "John Kimani",
      role: "Operations Manager",
      content: "TrackWise has transformed our delivery operations. We've reduced fuel costs by 25% and improved customer satisfaction significantly.",
      rating: 5
    },
    {
      name: "Sarah Wanjiku", 
      role: "Fleet Supervisor",
      content: "The predictive maintenance feature has saved us thousands in unexpected repairs. Our vehicles are running smoother than ever.",
      rating: 5
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-background/80 backdrop-blur-lg border-b border-border z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary-glow rounded-xl flex items-center justify-center animate-glow">
                <MapPin className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">TrackWise</h1>
                <p className="text-xs text-muted-foreground">Green Wells Energies</p>
              </div>
            </div>
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-muted-foreground hover:text-primary transition-colors">Features</a>
              <a href="#benefits" className="text-muted-foreground hover:text-primary transition-colors">Benefits</a>
              <a href="#testimonials" className="text-muted-foreground hover:text-primary transition-colors">Testimonials</a>
              <ThemeToggle variant="ghost" size="sm" />
              <Link to="/login">
                <Button className="bg-gradient-to-r from-primary to-primary-glow hover:shadow-lg hover:scale-105 transition-all duration-300">
                  Sign In
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
            
            {/* Mobile menu */}
            <div className="md:hidden flex items-center space-x-2">
              <ThemeToggle variant="ghost" size="sm" />
              <Link to="/login">
                <Button size="sm" className="bg-gradient-to-r from-primary to-primary-glow">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-24 pb-16 px-6">
        <div className="container mx-auto text-center">
          <div className={`transform transition-all duration-1000 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            <h1 className="text-5xl md:text-7xl font-bold text-foreground mb-6 leading-tight">
              Smarter Routes,<br />
              <span className="bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
                On-Time Deliveries
              </span>
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto leading-relaxed">
              TrackWise revolutionizes Green Wells Energies' LPG delivery network with real-time tracking, 
              AI-powered route optimization, and predictive maintenance for maximum efficiency and customer satisfaction.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link to="/login">
                <Button size="lg" className="bg-gradient-to-r from-primary to-primary-glow hover:shadow-lg hover:scale-105 transition-all duration-300 text-lg px-8 py-6">
                  Get Started
                  <ChevronRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
              <Link to="/signup">
                <Button variant="outline" size="lg" className="text-lg px-8 py-6 hover:bg-muted/50 transition-all duration-300">
                  Create Account
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 px-6 bg-gradient-to-r from-muted/20 to-muted/10">
        <div className="container mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div 
                key={index} 
                className={`text-center animate-fade-in-up ${stat.number === "25%" ? "delay-100" : stat.number === "94.2%" ? "delay-200" : stat.number === "30%" ? "delay-300" : "delay-500"}`}
              >
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 animate-float">
                  <div className="text-primary">{stat.icon}</div>
                </div>
                <div className="text-3xl md:text-4xl font-bold text-foreground mb-2">{stat.number}</div>
                <div className="text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-6">
        <div className="container mx-auto">
          <div className="text-center mb-16 animate-fade-in-up">
            <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
              Powerful Features for Modern Logistics
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Everything you need to optimize your delivery operations and improve efficiency
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {features.map((feature, index) => (
              <Card 
                key={index} 
                className={`p-8 hover:shadow-lg transition-all duration-500 animate-fade-in-up ${feature.delay} group hover:scale-105 bg-gradient-to-br from-card to-card/50`}
              >
                <div className="w-16 h-16 bg-primary/10 rounded-xl flex items-center justify-center mb-6 group-hover:bg-primary/20 transition-colors duration-300">
                  <div className="text-primary">{feature.icon}</div>
                </div>
                <h3 className="text-2xl font-semibold text-foreground mb-4">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="py-20 px-6 bg-gradient-to-b from-muted/20 to-background">
        <div className="container mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="animate-fade-in-up">
              <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-8">
                Transform Your Operations
              </h2>
              <div className="space-y-6">
                {[
                  "Reduce operational costs by up to 25%",
                  "Improve customer satisfaction with real-time updates",
                  "Prevent costly breakdowns with predictive maintenance",
                  "Make data-driven decisions with comprehensive analytics",
                  "Scale operations efficiently across multiple regions"
                ].map((benefit, index) => (
                  <div key={index} className="flex items-center space-x-4">
                    <CheckCircle className="w-6 h-6 text-success flex-shrink-0" />
                    <span className="text-muted-foreground text-lg">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="relative animate-slide-in-right">
              <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-primary-glow/20 rounded-2xl transform rotate-6"></div>
              <Card className="relative p-8 bg-gradient-to-br from-card to-card/50">
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-2xl font-bold text-foreground">142</div>
                      <div className="text-sm text-muted-foreground">Deliveries Today</div>
                    </div>
                    <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center">
                      <Truck className="w-6 h-6 text-success" />
                    </div>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-primary to-primary-glow w-4/5 animate-pulse"></div>
                  </div>
                  <div className="text-sm text-muted-foreground">94.2% on-time delivery rate</div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-20 px-6">
        <div className="container mx-auto">
          <div className="text-center mb-16 animate-fade-in-up">
            <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
              Trusted by Operations Teams
            </h2>
            <p className="text-xl text-muted-foreground">
              See how TrackWise is transforming delivery operations
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="p-8 animate-fade-in-up delay-200 hover:shadow-lg transition-all duration-300">
                <div className="flex items-center mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 text-warning fill-current" />
                  ))}
                </div>
                <p className="text-muted-foreground mb-6 leading-relaxed">"{testimonial.content}"</p>
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                    <Users className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <div className="font-semibold text-foreground">{testimonial.name}</div>
                    <div className="text-sm text-muted-foreground">{testimonial.role}</div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 bg-gradient-to-r from-primary/10 to-primary-glow/10">
        <div className="container mx-auto text-center">
          <div className="animate-fade-in-up">
            <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
              Ready to Optimize Your Deliveries?
            </h2>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Join Green Wells Energies in revolutionizing logistics with TrackWise's smart delivery solutions.
            </p>
            <Link to="/signup">
              <Button size="lg" className="bg-gradient-to-r from-primary to-primary-glow hover:shadow-lg hover:scale-105 transition-all duration-300 text-lg px-12 py-6">
                Get Started Now
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-border">
        <div className="container mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center space-x-3 mb-4 md:mb-0">
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary-glow rounded-lg flex items-center justify-center">
                <MapPin className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <div className="font-semibold text-foreground">TrackWise</div>
                <div className="text-sm text-muted-foreground">Green Wells Energies</div>
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
              © 2024 Green Wells Energies. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;