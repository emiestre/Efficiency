import React, { useState, useEffect } from 'react';
import { 
  Grid, 
  Paper, 
  Typography, 
  Box, 
  Card, 
  CardContent, 
  CardHeader,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip
} from '@mui/material';
import { 
  TrendingUp, 
  TrendingDown, 
  TrendingFlat,
  Warning,
  AttachMoney,
  Speed,
  Bolt
} from '@mui/icons-material';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

import { 
  getMockDashboardSummary, 
  getMockOEEData, 
  getMockCostingData, 
  getMockPowerConsumptionData,
  getMockForecastData
} from '../services/mockData';
import { KPIData, Alert, ForecastData } from '../models/types';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const Dashboard: React.FC = () => {
  const [summary, setSummary] = useState({
    dailyProduction: 0,
    monthlyProduction: 0,
    averageCostPerTon: 0,
    averageOEE: 0,
    powerEfficiency: 0,
    alerts: [] as Alert[]
  });
  
  const [oeeData, setOeeData] = useState<number[]>([]);
  const [costData, setCostData] = useState<number[]>([]);
  const [powerData, setPowerData] = useState<number[]>([]);
  const [forecastData, setForecastData] = useState<ForecastData[]>([]);
  const [labels, setLabels] = useState<string[]>([]);

  useEffect(() => {
    // Fetch mock data
    const dashboardSummary = getMockDashboardSummary();
    setSummary(dashboardSummary);
    
    // Get OEE data for chart
    const oeeDataRaw = getMockOEEData();
    const oeeByDate = oeeDataRaw.reduce((acc, item) => {
      if (!acc[item.date]) {
        acc[item.date] = [];
      }
      acc[item.date].push(item.oee);
      return acc;
    }, {} as Record<string, number[]>);
    
    // Get cost data for chart
    const costDataRaw = getMockCostingData();
    const costByDate = costDataRaw.reduce((acc, item) => {
      if (!acc[item.date]) {
        acc[item.date] = [];
      }
      const costPerTon = (item.rawMaterialCost + (item.laborHours * item.laborCostPerHour) + 
                          item.energyCost + item.maintenanceCost + item.otherCosts) / item.actualProductionVolume;
      acc[item.date].push(costPerTon);
      return acc;
    }, {} as Record<string, number[]>);
    
    // Get power data for chart
    const powerDataRaw = getMockPowerConsumptionData();
    const powerByDate = powerDataRaw.reduce((acc, item) => {
      if (!acc[item.date]) {
        acc[item.date] = [];
      }
      acc[item.date].push(item.powerUsage / item.productionVolume);
      return acc;
    }, {} as Record<string, number[]>);
    
    // Get forecast data
    const forecast = getMockForecastData();
    setForecastData(forecast);
    
    // Get last 14 days of data for charts
    const dates = Object.keys(oeeByDate).sort().slice(-14);
    setLabels(dates);
    
    // Calculate averages for each date
    const oeeAverages = dates.map(date => {
      const values = oeeByDate[date] || [];
      return values.length ? values.reduce((sum, val) => sum + val, 0) / values.length : 0;
    });
    setOeeData(oeeAverages);
    
    const costAverages = dates.map(date => {
      const values = costByDate[date] || [];
      return values.length ? values.reduce((sum, val) => sum + val, 0) / values.length : 0;
    });
    setCostData(costAverages);
    
    const powerAverages = dates.map(date => {
      const values = powerByDate[date] || [];
      return values.length ? values.reduce((sum, val) => sum + val, 0) / values.length : 0;
    });
    setPowerData(powerAverages);
  }, []);

  // KPI card with trend indicator
  const KPICard = ({ title, value, unit, trend, change }: { 
    title: string; 
    value: number; 
    unit: string;
    trend: 'up' | 'down' | 'stable';
    change: number;
  }) => {
    const formatValue = (val: number) => {
      if (val < 1) return (val * 100).toFixed(1) + '%';
      return val.toFixed(2);
    };
    
    const formatChange = (val: number) => {
      return val > 0 ? `+${val.toFixed(1)}%` : `${val.toFixed(1)}%`;
    };
    
    const getTrendIcon = () => {
      switch (trend) {
        case 'up':
          return <TrendingUp color={title.includes('OEE') ? 'success' : 'error'} />;
        case 'down':
          return <TrendingDown color={title.includes('OEE') ? 'error' : 'success'} />;
        default:
          return <TrendingFlat color="info" />;
      }
    };
    
    const getChangeColor = () => {
      if (title.includes('OEE')) {
        return change > 0 ? 'success.main' : change < 0 ? 'error.main' : 'text.secondary';
      }
      return change < 0 ? 'success.main' : change > 0 ? 'error.main' : 'text.secondary';
    };
    
    return (
      <Card elevation={3} sx={{ height: '100%' }}>
        <CardContent>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            {title}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
            <Typography variant="h4" component="div">
              {formatValue(value)}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }}>
              {unit}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {getTrendIcon()}
            <Typography variant="body2" sx={{ ml: 1, color: getChangeColor() }}>
              {formatChange(change)}
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  };

  // Chart component
  const ChartCard = ({ title, data, labels, color }: {
    title: string;
    data: number[];
    labels: string[];
    color: string;
  }) => {
    const chartData = {
      labels,
      datasets: [
        {
          label: title,
          data,
          borderColor: color,
          backgroundColor: `${color}33`,
          fill: true,
          tension: 0.4,
        },
      ],
    };
    
    const options = {
      responsive: true,
      plugins: {
        legend: {
          display: false,
        },
        title: {
          display: false,
        },
      },
      scales: {
        y: {
          beginAtZero: false,
        },
      },
    };
    
    return (
      <Card elevation={3} sx={{ height: '100%' }}>
        <CardHeader title={title} />
        <CardContent>
          <Line data={chartData} options={options} />
        </CardContent>
      </Card>
    );
  };

  // Alerts component
  const AlertsList = ({ alerts }: { alerts: Alert[] }) => {
    const getSeverityColor = (severity: string) => {
      switch (severity) {
        case 'high':
          return 'error';
        case 'medium':
          return 'warning';
        default:
          return 'info';
      }
    };
    
    const getAlertIcon = (type: string) => {
      switch (type) {
        case 'oee':
          return <Speed />;
        case 'cost':
          return <AttachMoney />;
        case 'power':
          return <Bolt />;
        default:
          return <Warning />;
      }
    };
    
    return (
      <Card elevation={3} sx={{ height: '100%' }}>
        <CardHeader title="Alerts & Notifications" />
        <Divider />
        <List sx={{ width: '100%' }}>
          {alerts.map((alert) => (
            <ListItem key={alert.id}>
              <ListItemIcon>
                {getAlertIcon(alert.type)}
              </ListItemIcon>
              <ListItemText 
                primary={alert.message} 
                secondary={new Date(alert.date).toLocaleString()} 
              />
              <Chip 
                label={alert.severity.toUpperCase()} 
                color={getSeverityColor(alert.severity) as any}
                size="small"
              />
            </ListItem>
          ))}
        </List>
      </Card>
    );
  };

  // Forecast component
  const ForecastCard = ({ data }: { data: ForecastData[] }) => {
    // Split data into historical and forecast
    const historical = data.filter(item => item.isActual);
    const forecast = data.filter(item => !item.isActual);
    
    // Prepare data for chart
    const chartData = {
      labels: data.map(item => item.date),
      datasets: [
        {
          label: 'Cost per Ton',
          data: data.map(item => item.costPerTon),
          borderColor: '#1976d2',
          backgroundColor: '#1976d233',
          fill: false,
          tension: 0.4,
          borderDash: (i: number) => data[i]?.isActual ? [] : [5, 5],
        },
        {
          label: 'OEE',
          data: data.map(item => item.oee * 100), // Convert to percentage
          borderColor: '#2e7d32',
          backgroundColor: '#2e7d3233',
          fill: false,
          tension: 0.4,
          borderDash: (i: number) => data[i]?.isActual ? [] : [5, 5],
          yAxisID: 'y1',
        },
      ],
    };
    
    const options = {
      responsive: true,
      plugins: {
        legend: {
          position: 'top' as const,
        },
        title: {
          display: false,
        },
      },
      scales: {
        y: {
          type: 'linear' as const,
          display: true,
          position: 'left' as const,
          title: {
            display: true,
            text: 'Cost per Ton ($)',
          },
        },
        y1: {
          type: 'linear' as const,
          display: true,
          position: 'right' as const,
          title: {
            display: true,
            text: 'OEE (%)',
          },
          grid: {
            drawOnChartArea: false,
          },
        },
      },
    };
    
    return (
      <Card elevation={3} sx={{ height: '100%' }}>
        <CardHeader title="Performance Forecast" />
        <CardContent>
          <Line data={chartData as any} options={options as any} />
          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Forecast predicts a {forecast[forecast.length - 1].costPerTon < historical[historical.length - 1].costPerTon ? 'decrease' : 'increase'} in cost per ton by {Math.abs(((forecast[forecast.length - 1].costPerTon / historical[historical.length - 1].costPerTon) - 1) * 100).toFixed(1)}% 
              and {forecast[forecast.length - 1].oee > historical[historical.length - 1].oee ? 'improvement' : 'decline'} in OEE by {Math.abs(((forecast[forecast.length - 1].oee / historical[historical.length - 1].oee) - 1) * 100).toFixed(1)}% 
              over the next 10 days.
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Typography variant="h4" gutterBottom>
        Production Efficiency Dashboard
      </Typography>
      
      {/* KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard 
            title="Cost per Ton" 
            value={summary.averageCostPerTon} 
            unit="$/ton" 
            trend="down" 
            change={-2.5} 
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard 
            title="OEE" 
            value={summary.averageOEE} 
            unit="" 
            trend="up" 
            change={1.8} 
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard 
            title="Power Efficiency" 
            value={summary.powerEfficiency} 
            unit="kWh/ton" 
            trend="down" 
            change={-3.2} 
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard 
            title="Daily Production" 
            value={summary.dailyProduction} 
            unit="tons" 
            trend="up" 
            change={5.1} 
          />
        </Grid>
      </Grid>
      
      {/* Charts */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <ChartCard 
            title="OEE Trend" 
            data={oeeData.map(val => val * 100)} // Convert to percentage
            labels={labels} 
            color="#2e7d32" 
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <ChartCard 
            title="Cost per Ton Trend" 
            data={costData} 
            labels={labels} 
            color="#1976d2" 
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <ChartCard 
            title="Power Usage per Ton" 
            data={powerData} 
            labels={labels} 
            color="#ed6c02" 
          />
        </Grid>
      </Grid>
      
      {/* Forecast and Alerts */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <ForecastCard data={forecastData} />
        </Grid>
        <Grid item xs={12} md={4}>
          <AlertsList alerts={summary.alerts} />
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;