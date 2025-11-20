'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface MeasurementData {
  time: string
  temperature: number
  pressure: number
  flow_rate: number
}

interface DeviceChartProps {
  data: MeasurementData[]
  title?: string
  description?: string
}

export function DeviceChart({ data, title = "Mesures en Temps Réel", description = "Données des dernières 24 heures" }: DeviceChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 12 }}
                tickFormatter={(value) => {
                  const date = new Date(value)
                  return `${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`
                }}
              />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                labelFormatter={(value) => new Date(value).toLocaleString('fr-FR')}
                formatter={(value: number) => [value.toFixed(2), '']}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="temperature"
                stroke="#ef4444"
                name="Température (°C)"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="pressure"
                stroke="#3b82f6"
                name="Pression (hPa)"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="flow_rate"
                stroke="#10b981"
                name="Débit (L/min)"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
