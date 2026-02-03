import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { FileText, Shield, Zap, Users, ArrowRight, Menu, X } from "lucide-react";
import { useState, useEffect } from "react";

export default function Home() {
  const { isAuthenticated, logout, user } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, navigate]);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <FileText className="w-8 h-8 text-indigo-600" />
              <span className="text-2xl font-bold text-slate-900">DocHub</span>
            </div>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-slate-600 hover:text-slate-900 transition">
                Features
              </a>
              <a href="#benefits" className="text-slate-600 hover:text-slate-900 transition">
                Benefits
              </a>
              <a href="#pricing" className="text-slate-600 hover:text-slate-900 transition">
                Pricing
              </a>
            </div>

            {/* Auth Buttons */}
            {user ? (
              <div className="hidden md:flex items-center gap-3">
                <span className="text-slate-600">Welcome, {user.name}</span>
                <Button
                  onClick={handleLogout}
                  variant="outline"
                  className="border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Logout
                </Button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-3">
                <Link to="/signin">
                  <Button
                    variant="outline"
                    className="border-slate-300 text-slate-700 hover:bg-slate-50"
                  >
                    Sign In
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button className="bg-indigo-600 hover:bg-indigo-700 text-white">
                    Get Started
                  </Button>
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 hover:bg-slate-100 rounded-lg"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6 text-slate-900" />
              ) : (
                <Menu className="w-6 h-6 text-slate-900" />
              )}
            </button>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden py-4 border-t border-slate-200 space-y-3">
              <a href="#features" className="block text-slate-600 hover:text-slate-900 py-2">
                Features
              </a>
              <a href="#benefits" className="block text-slate-600 hover:text-slate-900 py-2">
                Benefits
              </a>
              <a href="#pricing" className="block text-slate-600 hover:text-slate-900 py-2">
                Pricing
              </a>
              {!user && (
                <div className="flex flex-col gap-2 pt-2 border-t border-slate-200">
                  <Link to="/signin">
                    <Button className="w-full" variant="outline">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/signup">
                    <Button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
                      Get Started
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-block mb-6">
            <span className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded-full text-sm font-medium">
              ✨ Secure Document Management
            </span>
          </div>

          <h1 className="text-5xl sm:text-6xl font-bold text-slate-900 mb-6 leading-tight">
            Manage Your Documents{" "}
            <span className="bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
              Securely
            </span>
          </h1>

          <p className="text-xl text-slate-600 mb-8 max-w-2xl mx-auto leading-relaxed">
            DocHub helps you organize, store, and manage all your documents in one secure
            place. Access your files anytime, anywhere with enterprise-grade security.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/signup">
              <Button className="bg-indigo-600 hover:bg-indigo-700 text-white h-12 px-8 text-base flex items-center gap-2">
                Start Free <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/signin">
              <Button
                variant="outline"
                className="border-slate-300 text-slate-900 h-12 px-8 text-base hover:bg-slate-50"
              >
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">Powerful Features</h2>
            <p className="text-xl text-slate-600">Everything you need to manage documents efficiently</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Shield,
                title: "Enterprise Security",
                description: "End-to-end encryption and secure storage for all your sensitive documents"
              },
              {
                icon: Zap,
                title: "Lightning Fast",
                description: "Access your documents instantly with optimized cloud infrastructure"
              },
              {
                icon: Users,
                title: "Team Collaboration",
                description: "Share and collaborate with team members securely and efficiently"
              },
            ].map((feature, index) => (
              <div key={index} className="bg-white p-8 rounded-xl border border-slate-200 hover:border-indigo-300 transition">
                <feature.icon className="w-12 h-12 text-indigo-600 mb-4" />
                <h3 className="text-xl font-semibold text-slate-900 mb-3">{feature.title}</h3>
                <p className="text-slate-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">Why Choose DocHub?</h2>
            <p className="text-xl text-slate-600">Built for modern teams and organizations</p>
          </div>

          <div className="space-y-6">
            
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-slate-900 mb-4">Simple Pricing</h2>
          <p className="text-xl text-slate-600 mb-12">Choose the plan that fits your needs</p>

          <div className="bg-white p-8 rounded-xl border border-slate-200">
            <div className="mb-6">
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Free Forever</h3>
              <p className="text-slate-600 mb-4">Perfect for individuals and small teams</p>
            </div>
            <div className="text-4xl font-bold text-indigo-600 mb-6">$0</div>
            <ul className="text-left space-y-3 mb-8">
              <li className="flex items-center gap-2">
                <span className="text-indigo-600">✓</span>
                <span className="text-slate-700">Up to 5GB storage</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-indigo-600">✓</span>
                <span className="text-slate-700">Basic sharing features</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-indigo-600">✓</span>
                <span className="text-slate-700">Email support</span>
              </li>
            </ul>
            <Link to="/signup">
              <Button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white h-12">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-indigo-600 to-blue-600">
        <div className="max-w-3xl mx-auto text-center text-white">
          <h2 className="text-4xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-xl mb-8 opacity-90">Join thousands of users managing their documents securely</p>
          <Link to="/signup">
            <Button className="bg-white text-indigo-600 hover:bg-slate-100 h-12 px-8 text-base">
              Create Your Free Account
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-6 h-6" />
                <span className="text-lg font-bold">DocHub</span>
              </div>
              <p className="text-slate-400 text-sm max-w-sm">Secure document management for everyone. Store, organize, and share your documents with enterprise-grade security.</p>
            </div>
            <div>
              <h4 className="font-semibold mb-4 text-white">Product</h4>
              <ul className="text-slate-400 text-sm space-y-3">
                <li><a href="#features" className="hover:text-white transition">Features</a></li>
                <li><a href="#pricing" className="hover:text-white transition">Pricing</a></li>
                <li><a href="#" className="hover:text-white transition">Security</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-8 text-center text-slate-400 text-sm"></div>
        </div>
      </footer>
    </div>
  );
}
