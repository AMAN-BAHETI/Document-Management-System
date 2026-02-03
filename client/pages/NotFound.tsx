import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { FileText, ArrowLeft } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
      <div className="text-center max-w-lg">
        <div className="mb-8">
          <h1 className="text-8xl font-bold text-indigo-600 mb-4">404</h1>
          <p className="text-4xl font-bold text-slate-900 mb-2">Page Not Found</p>
          <p className="text-xl text-slate-600">
            Sorry, we couldn't find the page you're looking for. It might have been moved or deleted.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/">
            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white h-11 px-6 flex items-center gap-2 w-full sm:w-auto">
              <ArrowLeft className="w-4 h-4" />
              Go Home
            </Button>
          </Link>
          <Link to="/signin">
            <Button variant="outline" className="border-slate-300 h-11 px-6 w-full sm:w-auto">
              Sign In
            </Button>
          </Link>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-300">
          <div className="flex items-center justify-center gap-2 mb-4">
            <FileText className="w-6 h-6 text-indigo-600" />
            <p className="text-sm text-slate-600">Need help? Go to DocHub</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
