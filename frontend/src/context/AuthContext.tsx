import { createContext, useContext, useEffect, useRef, useState } from "react"

import { api } from "@/lib/api"

interface AuthContextType {
  isAuthenticated: boolean

  loading: boolean

  login: (email: string, password: string) => Promise<void>

  logout: () => void
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,

  loading: true,

  login: async () => {},

  logout: () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  const [loading, setLoading] = useState(true)

  const authRequestId = useRef(0)

  useEffect(() => {
    const requestId = ++authRequestId.current

    api<{ id: string; email: string; name: string }>("/auth/me")

      .then(() => {
        if (requestId === authRequestId.current) setIsAuthenticated(true)
      })

      .catch(() => {
        if (requestId === authRequestId.current) setIsAuthenticated(false)
      })

      .finally(() => {
        if (requestId === authRequestId.current) setLoading(false)
      })

    return () => {
      authRequestId.current += 1
    }
  }, [])

  const login = async (email: string, password: string): Promise<void> => {
    const requestId = ++authRequestId.current

    setLoading(true)

    try {
      await api<{ admin: { id: string; email: string; name: string } }>(
        "/auth/login",
        {
          method: "POST",

          body: JSON.stringify({ email, password }),
        },
      )

      if (requestId === authRequestId.current) setIsAuthenticated(true)
    } catch (error) {
      if (requestId === authRequestId.current) setIsAuthenticated(false)

      throw error
    } finally {
      if (requestId === authRequestId.current) setLoading(false)
    }
  }

  const logout = async () => {
    authRequestId.current += 1

    setIsAuthenticated(false)

    setLoading(false)

    try {
      await api<{ ok: boolean }>("/auth/logout", { method: "POST" })
    } catch {
      // ignore logout errors and close the local session anyway
    }
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
