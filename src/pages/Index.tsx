import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Shield, ArrowRight, Wallet, Lock, Zap, TrendingUp, CreditCard, Globe } from "lucide-react";

const Index = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background banking-bg flex flex-col">
      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-lg">
            <Shield className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold tracking-tight">SecureBank</span>
        </div>
        <div className="flex gap-2">
          {user ? (
            <Button className="gradient-primary text-primary-foreground shadow-lg" asChild>
              <Link to="/dashboard">Go to Dashboard <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          ) : (
            <>
              <Button variant="ghost" asChild><Link to="/login">Sign In</Link></Button>
              <Button className="gradient-primary text-primary-foreground shadow-lg" asChild>
                <Link to="/register">Get Started</Link>
              </Button>
            </>
          )}
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
            <Lock className="w-3.5 h-3.5" /> Bank-Grade Security
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.1] mb-6">
            Banking made
            <span className="block text-gradient-primary">simple & secure</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-xl mx-auto leading-relaxed">
            Open your account in minutes. Transfer money instantly. Check your balance anytime, anywhere.
          </p>
          <div className="flex gap-3 justify-center flex-wrap mb-20">
            <Button size="lg" className="gradient-primary text-primary-foreground shadow-lg h-12 px-8 text-base" asChild>
              <Link to={user ? "/dashboard" : "/register"}>
                {user ? "Go to Dashboard" : "Open an Account"} <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            {!user && (
              <Button size="lg" variant="outline" className="h-12 px-8 text-base glass-card" asChild>
                <Link to="/login">Sign In</Link>
              </Button>
            )}
          </div>

          {/* Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left">
            {[
              { icon: Wallet, title: "Instant Transfers", desc: "Send money to any account holder in seconds with real-time confirmation." },
              { icon: Lock, title: "Bank-Grade Security", desc: "Enterprise-level encryption and row-level data isolation for every account." },
              { icon: Zap, title: "Real-Time Balance", desc: "Check your balance instantly with secure backend verification." },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="glass-card rounded-2xl p-6 hover:shadow-2xl transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <Icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-base mb-1.5">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-6 mt-16 max-w-lg mx-auto">
            {[
              { icon: TrendingUp, value: "99.9%", label: "Uptime" },
              { icon: CreditCard, value: "₹0", label: "Transfer Fee" },
              { icon: Globe, value: "24/7", label: "Access" },
            ].map(({ icon: Icon, value, label }) => (
              <div key={label} className="text-center">
                <Icon className="w-5 h-5 text-primary mx-auto mb-2" />
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/30 py-6 text-center text-xs text-muted-foreground">
        © 2026 SecureBank. All rights reserved. Protected by enterprise-grade encryption.
      </footer>
    </div>
  );
};

export default Index;
