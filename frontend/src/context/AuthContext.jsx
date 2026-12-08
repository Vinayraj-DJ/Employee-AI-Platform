
import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => sessionStorage.getItem("token")
  );

  const [user, setUser] = useState(() => {
    const savedUser = sessionStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  // Login function
  const login = (loginData) => {
    sessionStorage.setItem("token", loginData.token);
    sessionStorage.setItem("user", JSON.stringify(loginData.user));

    setToken(loginData.token);
    setUser(loginData.user);
  };

  // NEW: Update logged-in user information
  const updateUser = (updatedData) => {
    setUser((previousUser) => {
      const updatedUser = {
        ...previousUser,
        ...updatedData,
      };

      sessionStorage.setItem("user", JSON.stringify(updatedUser));

      return updatedUser;
    });
  };

  // Logout function
  const logout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token && user),
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
