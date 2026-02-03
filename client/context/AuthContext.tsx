import React, { createContext, useContext, useState, useEffect } from "react";
import { User, SignUpRequest, SignInRequest } from "@shared/api";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  signUp: (data: SignUpRequest) => Promise<{ success: boolean; message: string }>;
  signIn: (data: SignInRequest) => Promise<{ success: boolean; message: string }>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check if user is authenticated on mount
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem("authToken");
      if (!token) {
        setLoading(false);
        return;
      }

      const response = await fetch("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
        setIsAuthenticated(true);
      } else {
        localStorage.removeItem("authToken");
        setUser(null);
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error("Auth check error:", error);
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (
    data: SignUpRequest
  ): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const responseData = await response.json();

      if (responseData.success && responseData.token && responseData.user) {
        localStorage.setItem("authToken", responseData.token);
        setUser(responseData.user);
        setIsAuthenticated(true);
      }

      return {
        success: responseData.success,
        message: responseData.message,
      };
    } catch (error) {
      console.error("Sign up error:", error);
      return {
        success: false,
        message: "An error occurred during sign up",
      };
    }
  };

  const signIn = async (
    data: SignInRequest
  ): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await fetch("/api/auth/signin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const responseData = await response.json();

      if (responseData.success && responseData.token && responseData.user) {
        localStorage.setItem("authToken", responseData.token);
        setUser(responseData.user);
        setIsAuthenticated(true);
      }

      return {
        success: responseData.success,
        message: responseData.message,
      };
    } catch (error) {
      console.error("Sign in error:", error);
      return {
        success: false,
        message: "An error occurred during sign in",
      };
    }
  };

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
      });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      localStorage.removeItem("authToken");
      setUser(null);
      setIsAuthenticated(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated,
        signUp,
        signIn,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
