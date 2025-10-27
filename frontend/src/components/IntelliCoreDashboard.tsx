'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Users, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  Activity
} from 'lucide-react'

interface Client {
  client_id: string
  client_name: string
  revenue: number
  cost: number
  profit: number
  margin_percentage: number
  profitability_status: string
  risk_level: string
  churn_probability: number
  churn_percentage: number
  churn_risk_level: string
  satisfaction_score: number
  support_tickets: number
  contract_months: number
  ml_confidence: number
}

interface DashboardData {
  timestamp: string
  kpis: {
    total_clients: number
    total_revenue: number
    total_cost: number
    total_profit: number
    average_margin: number
    high_risk_clients: number
    average_satisfaction: number
  }
  profitability_distribution: {
    highly_profitable: number
    profitable: number
    low_margin: number
  }
  churn_distribution: {
    critical: number
    high: number
    medium: number
    low: number
  }
  clients: Client[]
}

export default function IntelliCoreDashboard() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30000) // Refresh every 30 seconds
    return () => clearInterval(interval)
  }, [])

  const fetchData = async () => {
    try {
      const response = await fetch('http://localhost:8002/api/dashboard')
      if (!response.ok) throw new Error('Failed to fetch data')
      const jsonData = await response.json()
      setData(jsonData)
      setLoading(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Activity className="w-12 h-12 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-lg">Loading IntelliCore Analytics...</p>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-96">
          <CardHeader>
            <CardTitle className="text-red-600">Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p>{error || 'No data available'}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value)
  }

  const getRiskColor = (risk: string) => {
    switch (risk.toLowerCase()) {
      case 'critical': return 'destructive'
      case 'high': return 'destructive'
      case 'medium': return 'warning'
      case 'low': return 'success'
      default: return 'secondary'
    }
  }

  const getStatusColor = (status: string) => {
    if (status.includes('Highly')) return 'success'
    if (status.includes('Profitable')) return 'warning'
    return 'destructive'
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          IntelliCore Analytics Engine
        </h1>
        <p className="text-slate-600 dark:text-slate-400 mt-2">
          Real-time ML-powered insights • Last updated: {new Date(data.timestamp).toLocaleTimeString()}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(data.kpis.total_revenue)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {data.kpis.total_clients} active clients
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Profit</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(data.kpis.total_profit)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {data.kpis.average_margin.toFixed(1)}% average margin
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">High Risk Clients</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.kpis.high_risk_clients}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Churn probability &gt; 50%
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Avg Satisfaction</CardTitle>
            <Users className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.kpis.average_satisfaction.toFixed(1)}/5.0</div>
            <Progress value={data.kpis.average_satisfaction * 20} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      {/* Distribution Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Profitability Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Profitability Distribution</CardTitle>
            <CardDescription>Client segmentation by profit margin</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Highly Profitable</span>
                  <span className="text-sm text-muted-foreground">
                    {data.profitability_distribution.highly_profitable} clients
                  </span>
                </div>
                <Progress 
                  value={(data.profitability_distribution.highly_profitable / data.kpis.total_clients) * 100} 
                  className="h-2 bg-green-200"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Profitable</span>
                  <span className="text-sm text-muted-foreground">
                    {data.profitability_distribution.profitable} clients
                  </span>
                </div>
                <Progress 
                  value={(data.profitability_distribution.profitable / data.kpis.total_clients) * 100} 
                  className="h-2 bg-yellow-200"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Low Margin</span>
                  <span className="text-sm text-muted-foreground">
                    {data.profitability_distribution.low_margin} clients
                  </span>
                </div>
                <Progress 
                  value={(data.profitability_distribution.low_margin / data.kpis.total_clients) * 100} 
                  className="h-2 bg-red-200"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Churn Risk Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Churn Risk Distribution</CardTitle>
            <CardDescription>ML-predicted churn probability</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-red-600">Critical</span>
                  <span className="text-sm text-muted-foreground">
                    {data.churn_distribution.critical} clients
                  </span>
                </div>
                <Progress 
                  value={(data.churn_distribution.critical / data.kpis.total_clients) * 100} 
                  className="h-2 bg-red-200"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-orange-600">High</span>
                  <span className="text-sm text-muted-foreground">
                    {data.churn_distribution.high} clients
                  </span>
                </div>
                <Progress 
                  value={(data.churn_distribution.high / data.kpis.total_clients) * 100} 
                  className="h-2 bg-orange-200"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-yellow-600">Medium</span>
                  <span className="text-sm text-muted-foreground">
                    {data.churn_distribution.medium} clients
                  </span>
                </div>
                <Progress 
                  value={(data.churn_distribution.medium / data.kpis.total_clients) * 100} 
                  className="h-2 bg-yellow-200"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-green-600">Low</span>
                  <span className="text-sm text-muted-foreground">
                    {data.churn_distribution.low} clients
                  </span>
                </div>
                <Progress 
                  value={(data.churn_distribution.low / data.kpis.total_clients) * 100} 
                  className="h-2 bg-green-200"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Client List */}
      <Card>
        <CardHeader>
          <CardTitle>Client Analytics</CardTitle>
          <CardDescription>Real-time ML predictions for all clients</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Client</th>
                  <th className="text-right p-2">Revenue</th>
                  <th className="text-right p-2">Profit</th>
                  <th className="text-right p-2">Margin</th>
                  <th className="text-center p-2">Status</th>
                  <th className="text-right p-2">Churn Risk</th>
                  <th className="text-center p-2">Risk Level</th>
                  <th className="text-center p-2">ML Confidence</th>
                </tr>
              </thead>
              <tbody>
                {data.clients.slice(0, 10).map((client) => (
                  <tr key={client.client_id} className="border-b hover:bg-slate-50 dark:hover:bg-slate-800">
                    <td className="p-2 font-medium">{client.client_name}</td>
                    <td className="p-2 text-right">{formatCurrency(client.revenue)}</td>
                    <td className="p-2 text-right">{formatCurrency(client.profit)}</td>
                    <td className="p-2 text-right font-semibold">
                      {client.margin_percentage.toFixed(1)}%
                    </td>
                    <td className="p-2 text-center">
                      <Badge variant={getStatusColor(client.profitability_status) as any}>
                        {client.profitability_status}
                      </Badge>
                    </td>
                    <td className="p-2 text-right font-semibold">
                      {client.churn_percentage.toFixed(1)}%
                    </td>
                    <td className="p-2 text-center">
                      <Badge variant={getRiskColor(client.churn_risk_level) as any}>
                        {client.churn_risk_level}
                      </Badge>
                    </td>
                    <td className="p-2 text-center">
                      <span className="text-sm font-medium">
                        {(client.ml_confidence * 100).toFixed(0)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground mt-4 text-center">
            Showing 10 of {data.clients.length} clients • Powered by IntelliCore ML Engine
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
