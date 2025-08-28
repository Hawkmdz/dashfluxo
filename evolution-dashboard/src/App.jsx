import { AuthProvider, useAuth } from './hooks/useAuth.jsx'
import LoginForm from './components/LoginForm'
import Dashboard from './components/Dashboard'
import { Loader2, Sparkles } from 'lucide-react'
import './App.css'

// Componente de loading
const LoadingScreen = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="text-center space-y-4">
      <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center mx-auto animate-pulse">
        <Sparkles className="w-8 h-8 text-primary-foreground" />
      </div>
      <div className="space-y-2">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
        <p className="text-muted-foreground">Carregando Evolution Dashboard...</p>
      </div>
    </div>
  </div>
)

// Componente principal da aplicação
const AppContent = () => {
  const { authenticated, loading, login } = useAuth()

  if (loading) {
    return <LoadingScreen />
  }

  if (!authenticated) {
    return <LoginForm onLogin={login} />
  }

  return <Dashboard />
}

// App principal com provider de autenticação
function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App

