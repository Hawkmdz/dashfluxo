import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx'
import { Alert, AlertDescription } from '@/components/ui/alert.jsx'
import { Loader2, MessageSquare, Users, Send, QrCode, Smartphone, CheckCircle, AlertCircle, Sparkles, TrendingUp, LogOut, User } from 'lucide-react'
import { useAuth } from '../hooks/useAuth.jsx'
import QRCode from 'qrcode'

const API_BASE_URL = 'http://localhost:5000/api/evolution'

const Dashboard = () => {
  const { user, logout } = useAuth()
  const [instanceName, setInstanceName] = useState('')
  const [instances, setInstances] = useState([])
  const [selectedInstance, setSelectedInstance] = useState(null)
  const [qrCodeData, setQrCodeData] = useState('')
  const [qrCodeImage, setQrCodeImage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [metrics, setMetrics] = useState({
    messages_sent: 0,
    messages_received: 0,
    leads_received: 0
  })

  // Carregar instâncias existentes
  useEffect(() => {
    loadInstances()
  }, [])

  const loadInstances = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/instances`, {
        credentials: 'include'
      })
      const data = await response.json()
      
      if (data.success) {
        setInstances(data.instances)
      }
    } catch (err) {
      console.error('Erro ao carregar instâncias:', err)
    }
  }

  const createInstance = async () => {
    if (!instanceName.trim()) {
      setError('Por favor, insira um nome para a instância')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API_BASE_URL}/instances`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          instanceName: instanceName
        })
      })

      const data = await response.json()

      if (data.success) {
        await loadInstances()
        setSelectedInstance(data.instance)
        setInstanceName('')
        
        // Obter QR code da nova instância
        await getQrCode(data.instance.instance_name)
      } else {
        setError(data.error || 'Erro ao criar instância')
      }
    } catch (err) {
      setError('Erro ao criar instância. Verifique se o backend está rodando.')
    } finally {
      setLoading(false)
    }
  }

  const getQrCode = async (instanceName) => {
    try {
      const response = await fetch(`${API_BASE_URL}/instances/${instanceName}/qrcode`, {
        credentials: 'include'
      })
      const data = await response.json()
      
      if (data.success) {
        setQrCodeData(data.qrcode)
        
        // Gerar imagem do QR code
        const qrImage = await QRCode.toDataURL(data.qrcode, {
          width: 280,
          margin: 2,
          color: {
            dark: '#0F172A',
            light: '#FFFFFF'
          }
        })
        setQrCodeImage(qrImage)
      }
    } catch (err) {
      console.error('Erro ao obter QR code:', err)
    }
  }

  const getMetrics = async (instanceName) => {
    try {
      const response = await fetch(`${API_BASE_URL}/instances/${instanceName}/metrics`, {
        credentials: 'include'
      })
      const data = await response.json()
      
      if (data.success) {
        setMetrics(data.metrics)
      }
    } catch (err) {
      console.error('Erro ao obter métricas:', err)
    }
  }

  const selectInstance = async (instance) => {
    setSelectedInstance(instance)
    setLoading(true)

    try {
      if (instance.status === 'waiting_qr' || instance.status === 'created') {
        await getQrCode(instance.instance_name)
      } else {
        setQrCodeData('')
        setQrCodeImage('')
      }

      await getMetrics(instance.instance_name)
    } catch (err) {
      setError('Erro ao carregar dados da instância')
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'connected':
        return <Badge className="status-connected"><CheckCircle className="w-3 h-3 mr-1" />Conectado</Badge>
      case 'waiting_qr':
      case 'created':
        return <Badge className="status-waiting"><QrCode className="w-3 h-3 mr-1" />Aguardando QR</Badge>
      case 'disconnected':
        return <Badge className="status-disconnected"><AlertCircle className="w-3 h-3 mr-1" />Desconectado</Badge>
      default:
        return <Badge variant="secondary">Desconhecido</Badge>
    }
  }

  const handleLogout = async () => {
    await logout()
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header moderno com logout */}
      <div className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Evolution Dashboard</h1>
                <p className="text-sm text-muted-foreground">Gerencie suas instâncias WhatsApp com autonomia total</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <TrendingUp className="w-4 h-4" />
                <span>{instances.length} instância{instances.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 text-sm">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span className="font-medium text-foreground">{user?.username}</span>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleLogout}
                  className="flex items-center gap-2 hover:bg-destructive hover:text-destructive-foreground transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sair
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar moderna */}
          <div className="lg:col-span-1">
            <Card className="sidebar-modern animate-fade-in">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Smartphone className="w-5 h-5 text-primary" />
                  Suas Instâncias
                </CardTitle>
                <CardDescription>
                  Crie e gerencie suas instâncias WhatsApp
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Formulário de criação moderno */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="instanceName" className="text-sm font-medium">Nome da Instância</Label>
                    <Input
                      id="instanceName"
                      placeholder="Ex: Loja Virtual, Atendimento..."
                      value={instanceName}
                      onChange={(e) => setInstanceName(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && createInstance()}
                      className="transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <Button 
                    onClick={createInstance} 
                    disabled={loading}
                    className="w-full gradient-primary hover:shadow-lg transition-all duration-300"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Criando...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 mr-2" />
                        Criar Nova Instância
                      </>
                    )}
                  </Button>
                </div>

                {error && (
                  <Alert variant="destructive" className="animate-fade-in">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {/* Lista de instâncias moderna */}
                <div className="space-y-3">
                  {instances.map((instance) => (
                    <Card 
                      key={instance.id}
                      className={`cursor-pointer card-hover transition-all duration-300 ${
                        selectedInstance?.id === instance.id 
                          ? 'ring-2 ring-primary/50 bg-primary/5' 
                          : 'hover:bg-muted/50'
                      }`}
                      onClick={() => selectInstance(instance)}
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-3">
                          <h3 className="font-semibold text-foreground truncate">{instance.instance_name}</h3>
                          {getStatusBadge(instance.status)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Criado em {new Date(instance.created_at).toLocaleDateString('pt-BR')}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                  
                  {instances.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <Smartphone className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p className="text-sm">Nenhuma instância criada ainda</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Conteúdo Principal moderno */}
          <div className="lg:col-span-3">
            {selectedInstance ? (
              <div className="animate-fade-in">
                <Tabs defaultValue="qrcode" className="space-y-6">
                  <TabsList className="grid w-full grid-cols-2 bg-muted/50">
                    <TabsTrigger value="qrcode" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                      <QrCode className="w-4 h-4 mr-2" />
                      QR Code
                    </TabsTrigger>
                    <TabsTrigger value="metrics" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                      <TrendingUp className="w-4 h-4 mr-2" />
                      Métricas
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="qrcode">
                    <Card className="qr-container animate-fade-in">
                      <CardHeader className="text-center pb-6">
                        <CardTitle className="flex items-center justify-center gap-2 text-xl">
                          <QrCode className="w-6 h-6 text-primary" />
                          QR Code - {selectedInstance.instance_name}
                        </CardTitle>
                        <CardDescription className="text-base">
                          {selectedInstance.status === 'connected' 
                            ? 'Instância conectada com sucesso! Sua automação está ativa.'
                            : 'Escaneie o QR code com seu WhatsApp para conectar a instância'
                          }
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="flex flex-col items-center space-y-6">
                        {selectedInstance.status === 'connected' ? (
                          <div className="text-center">
                            <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center mx-auto mb-4">
                              <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
                            </div>
                            <h3 className="text-2xl font-bold text-green-700 dark:text-green-400 mb-2">Conectado!</h3>
                            <p className="text-muted-foreground max-w-md">
                              Sua instância está ativa e funcionando. Todas as mensagens estão sendo processadas automaticamente.
                            </p>
                          </div>
                        ) : qrCodeImage ? (
                          <div className="text-center space-y-6">
                            <div className="p-6 bg-white rounded-2xl shadow-lg inline-block">
                              <img 
                                src={qrCodeImage} 
                                alt="QR Code" 
                                className="mx-auto"
                              />
                            </div>
                            <div className="max-w-md space-y-3">
                              <div className="flex items-center justify-center gap-2 text-primary font-medium">
                                <Smartphone className="w-4 h-4" />
                                <span>Como escanear</span>
                              </div>
                              <ol className="text-sm text-muted-foreground space-y-2 text-left">
                                <li className="flex gap-2">
                                  <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center flex-shrink-0 mt-0.5">1</span>
                                  Abra o WhatsApp no seu celular
                                </li>
                                <li className="flex gap-2">
                                  <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center flex-shrink-0 mt-0.5">2</span>
                                  Vá em <strong>Dispositivos conectados</strong>
                                </li>
                                <li className="flex gap-2">
                                  <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center flex-shrink-0 mt-0.5">3</span>
                                  Escaneie este QR code
                                </li>
                              </ol>
                            </div>
                          </div>
                        ) : loading ? (
                          <div className="text-center py-12">
                            <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-primary" />
                            <p className="text-muted-foreground">Gerando QR code...</p>
                          </div>
                        ) : null}
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="metrics">
                    <div className="space-y-6 animate-fade-in">
                      {/* Cards de métricas modernos */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Card className="metrics-card">
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                              <div className="space-y-2">
                                <p className="text-sm font-medium text-muted-foreground">Mensagens Enviadas</p>
                                <p className="text-3xl font-bold text-foreground">{metrics.messages_sent || 0}</p>
                                <p className="text-xs text-muted-foreground">Total de mensagens enviadas</p>
                              </div>
                              <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                                <Send className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                              </div>
                            </div>
                          </CardContent>
                        </Card>

                        <Card className="metrics-card">
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                              <div className="space-y-2">
                                <p className="text-sm font-medium text-muted-foreground">Mensagens Recebidas</p>
                                <p className="text-3xl font-bold text-foreground">{metrics.messages_received || 0}</p>
                                <p className="text-xs text-muted-foreground">Total de mensagens recebidas</p>
                              </div>
                              <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-900/20 flex items-center justify-center">
                                <MessageSquare className="w-6 h-6 text-green-600 dark:text-green-400" />
                              </div>
                            </div>
                          </CardContent>
                        </Card>

                        <Card className="metrics-card">
                          <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                              <div className="space-y-2">
                                <p className="text-sm font-medium text-muted-foreground">Leads Capturados</p>
                                <p className="text-3xl font-bold text-foreground">{metrics.leads_received || 0}</p>
                                <p className="text-xs text-muted-foreground">Novos contatos identificados</p>
                              </div>
                              <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/20 flex items-center justify-center">
                                <Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </div>

                      {/* Informações da instância */}
                      <Card className="animate-fade-in">
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Smartphone className="w-5 h-5 text-primary" />
                            Informações da Instância
                          </CardTitle>
                          <CardDescription>
                            Detalhes técnicos da instância {selectedInstance.instance_name}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                              <div>
                                <p className="text-sm font-medium text-muted-foreground mb-2">ID da Instância</p>
                                <div className="p-3 bg-muted rounded-lg">
                                  <p className="text-sm font-mono text-foreground break-all">
                                    {selectedInstance.instance_id || 'N/A'}
                                  </p>
                                </div>
                              </div>
                              <div>
                                <p className="text-sm font-medium text-muted-foreground mb-2">Status Atual</p>
                                <div className="flex items-center gap-2">
                                  {getStatusBadge(selectedInstance.status)}
                                </div>
                              </div>
                            </div>
                            <div className="space-y-4">
                              <div>
                                <p className="text-sm font-medium text-muted-foreground mb-2">Criado em</p>
                                <p className="text-sm text-foreground">
                                  {new Date(selectedInstance.created_at).toLocaleString('pt-BR')}
                                </p>
                              </div>
                              <div>
                                <p className="text-sm font-medium text-muted-foreground mb-2">Última Atividade</p>
                                <p className="text-sm text-foreground">
                                  {metrics.last_activity 
                                    ? new Date(metrics.last_activity).toLocaleString('pt-BR')
                                    : 'Nenhuma atividade registrada'
                                  }
                                </p>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            ) : (
              <Card className="h-96 flex items-center justify-center animate-fade-in">
                <CardContent className="text-center space-y-4">
                  <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto">
                    <Smartphone className="w-10 h-10 text-muted-foreground" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-semibold text-foreground">
                      Selecione uma instância
                    </h3>
                    <p className="text-muted-foreground max-w-md">
                      Escolha uma instância na lista ao lado ou crie uma nova para começar a gerenciar suas automações WhatsApp
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard

