'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { api } from '@/lib/api'
import type { User, AuthTokens } from '@gatekept/shared'

interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  register: (data: RegisterData) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
}

interface RegisterData {
  email: string
  password: string
  displayName: string
  age: number
  gender: 'male' | 'female' | 'nonbinary' | 'other'
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Check for stored tokens on mount
  useEffect(() => {
    const tokens = localStorage.getItem('tokens')
    if (tokens) {
      refreshUser()
    } else {
      setIsLoading(false)
    }
  }, [])

  const login = async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password })
    const { user, tokens } = response.data.data
    
    localStorage.setItem('tokens', JSON.stringify(tokens))
    setUser(user)
  }

  const register = async (data: RegisterData) => {
    const response = await api.post('/auth/register', data)
    const { user, tokens } = response.data.data
    
    localStorage.setItem('tokens', JSON.stringify(tokens))
    setUser(user)
  }

  const logout = () => {
    localStorage.removeItem('tokens')
    setUser(null)
  }

  const refreshUser = async () => {
    try {
      const response = await api.get('/auth/me')
      setUser(response.data.data.user)
    } catch (error) {
      localStorage.removeItem('tokens')
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}