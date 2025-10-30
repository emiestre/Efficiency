import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Paper,
  Card,
  CardContent,
  CardHeader,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Slider,
  Button,
  Alert,
  TextField,
} from '@mui/material';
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
  Filler,
} from 'chart.js';

import { ForecastData } from '../models/types';
import { getMockForecastData } from '../services/mockData';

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

const ForecastModule: React.FC = () => {
  const [forecastData, setForecastData] = useState<ForecastData[]>([]);
  const [metricType, setMetricType] = useState<string>('oee');
  const [department, setDepartment] = useState<string>('');
  const [improvementFactor, setImprovementFactor] = useState<number>(0);
  const [simulationResults, setSimulationResults] = useState<any>(null);
  const [customParams, setCustomParams] = useState({
    downtime: 0,
    energyRate: 0,
    laborRate: 0,
  });

  // Load mock data
  useEffect(() => {
    const data = getMockForecastData();
    setForecastData(data);
    
    // Set default custom parameters
    setCustomParams({
      downtime: 120, // minutes per day
      energyRate: 0.12, // $ per kWh
      laborRate: 25, // $ per hour
    });
  }, []);

  // Get unique departments
  const departments = [...new Set(forecastData.map(item => item.department))];

  // Prepare forecast chart data
  const prepareForecastData = () => {
    if (forecastData.length === 0) return { labels: [], datasets: [] };
    
    // Filter data by department and metric type
    let filtered = [...forecastData];
    if (department) {
      filtered = filtered.filter(item => item.department === department);
    }
    
    // Sort by date
    filtered.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    // Split into historical and forecast data
    const historicalData = filtered.filter(item => !item.isForecast);
    const forecastData = filtered.filter(item => item.isForecast);
    
    // Get the metric values based on selected metric type
    const getMetricValue = (item: ForecastData) => {
      switch (metricType) {
        case 'oee':
          return item.oee;
        case 'costPerTon':
          return item.costPerTon;
        case 'powerPerTon':
          return item.powerPerTon;
        default:
          return item.oee;
      }
    };
    
    // Apply improvement factor to forecast data if set
    const improvedForecastData = forecastData.map(item => {
      const value = getMetricValue(item);
      
      // For OEE, increase by factor (capped at 100%)
      if (metricType === 'oee') {
        return Math.min(value * (1 + improvementFactor / 100), 100);
      } 
      // For costs and power, decrease by factor
      else {
        return value * (1 - improvementFactor / 100);
      }
    });
    
    return {
      labels: [
        ...historicalData.map(item => item.date),
        ...forecastData.map(item => item.date)
      ],
      datasets: [
        {
          label: 'Historical Data',
          data: historicalData.map(getMetricValue),
          borderColor: 'rgba(25, 118, 210, 1)',
          backgroundColor: 'rgba(25, 118, 210, 0.2)',
          pointRadius: 3,
        },
        {
          label: 'Forecast',
          data: [
            ...Array(historicalData.length).fill(null),
            ...forecastData.map(getMetricValue)
          ],
          borderColor: 'rgba(237, 108, 2, 1)',
          backgroundColor: 'rgba(237, 108, 2, 0.2)',
          borderDash: [5, 5],
          pointRadius: 3,
        },
        {
          label: 'Improved Forecast',
          data: [
            ...Array(historicalData.length).fill(null),
            ...improvedForecastData
          ],
          borderColor: 'rgba(46, 125, 50, 1)',
          backgroundColor: 'rgba(46, 125, 50, 0.2)',
          borderDash: [3, 3],
          pointRadius: 3,
        },
      ],
    };
  };

  // Get chart options based on metric type
  const getChartOptions = () => {
    let title = '';
    let yAxisLabel = '';
    
    switch (metricType) {
      case 'oee':
        title = 'OEE Forecast';
        yAxisLabel = 'OEE (%)';
        break;
      case 'costPerTon':
        title = 'Cost per Ton Forecast';
        yAxisLabel = 'Cost per Ton ($)';
        break;
      case 'powerPerTon':
        title = 'Power per Ton Forecast';
        yAxisLabel = 'kWh per Ton';
        break;
      default:
        title = 'Forecast';
        yAxisLabel = 'Value';
    }
    
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: title,
          font: {
            size: 16,
          },
        },
        tooltip: {
          mode: 'index' as const,
          intersect: false,
        },
      },
      scales: {
        y: {
          title: {
            display: true,
            text: yAxisLabel,
          },
          min: metricType === 'oee' ? 0 : undefined,
          max: metricType === 'oee' ? 100 : undefined,
        },
      },
    };
  };

  // Run simulation with current parameters
  const runSimulation = () => {
    // Get the latest forecast data
    const latestForecast = forecastData
      .filter(item => item.isForecast && (!department || item.department === department))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    
    if (!latestForecast) {
      return;
    }
    
    // Calculate baseline metrics
    const baselineOEE = latestForecast.oee;
    const baselineCostPerTon = latestForecast.costPerTon;
    const baselinePowerPerTon = latestForecast.powerPerTon;
    
    // Calculate improved metrics
    const improvedOEE = Math.min(baselineOEE * (1 + improvementFactor / 100), 100);
    const improvedCostPerTon = baselineCostPerTon * (1 - improvementFactor / 100);
    const improvedPowerPerTon = baselinePowerPerTon * (1 - improvementFactor / 100);
    
    // Calculate production impact (assuming 20 days per month, 24 hours per day)
    const productionHoursPerDay = 24 - (customParams.downtime / 60);
    const baselineProduction = 100; // Assuming 100 tons per day as baseline
    const improvedProduction = baselineProduction * (improvedOEE / baselineOEE);
    
    // Calculate financial impact
    const additionalProduction = (improvedProduction - baselineProduction) * 20; // monthly
    const costSavingsPerTon = baselineCostPerTon - improvedCostPerTon;
    const totalCostSavings = costSavingsPerTon * improvedProduction * 20; // monthly
    
    // Calculate energy savings
    const energySavingsPerTon = baselinePowerPerTon - improvedPowerPerTon;
    const totalEnergySavings = energySavingsPerTon * improvedProduction * 20; // monthly in kWh
    const energyCostSavings = totalEnergySavings * customParams.energyRate;
    
    // Set simulation results
    setSimulationResults({
      baselineOEE,
      improvedOEE,
      baselineCostPerTon,
      improvedCostPerTon,
      baselinePowerPerTon,
      improvedPowerPerTon,
      additionalProduction,
      totalCostSavings,
      energySavingsPerTon,
      totalEnergySavings,
      energyCostSavings,
    });
  };

  // Get recommendations based on simulation results
  const getRecommendations = () => {
    if (!simulationResults) return [];
    
    const recommendations = [];
    
    if (improvementFactor >= 5) {
      recommendations.push(`Reduce downtime by ${improvementFactor}% to increase OEE from ${simulationResults.baselineOEE.toFixed(1)}% to ${simulationResults.improvedOEE.toFixed(1)}%`);
    }
    
    if (simulationResults.totalCostSavings > 1000) {
      recommendations.push(`Implement cost reduction measures to save $${simulationResults.totalCostSavings.toFixed(2)} per month`);
    }
    
    if (simulationResults.energyCostSavings > 500) {
      recommendations.push(`Optimize energy usage to save ${simulationResults.totalEnergySavings.toFixed(0)} kWh ($${simulationResults.energyCostSavings.toFixed(2)}) per month`);
    }
    
    if (simulationResults.additionalProduction > 10) {
      recommendations.push(`Increase production capacity to gain additional ${simulationResults.additionalProduction.toFixed(1)} tons per month`);
    }
    
    return recommendations;
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Typography variant="h4" gutterBottom>
        Forecast & Predictive Analysis
      </Typography>
      
      {/* Filters and Controls */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Metric</InputLabel>
              <Select
                value={metricType}
                label="Metric"
                onChange={(e) => setMetricType(e.target.value)}
              >
                <MenuItem value="oee">Overall Equipment Effectiveness (OEE)</MenuItem>
                <MenuItem value="costPerTon">Cost per Ton</MenuItem>
                <MenuItem value="powerPerTon">Power per Ton</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Department</InputLabel>
              <Select
                value={department}
                label="Department"
                onChange={(e) => setDepartment(e.target.value)}
              >
                <MenuItem value="">All Departments</MenuItem>
                {departments.map((dept) => (
                  <MenuItem key={dept} value={dept}>{dept}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography gutterBottom>
              Improvement Factor: {improvementFactor}%
            </Typography>
            <Slider
              value={improvementFactor}
              onChange={(_, value) => setImprovementFactor(value as number)}
              aria-labelledby="improvement-factor-slider"
              valueLabelDisplay="auto"
              step={1}
              marks
              min={0}
              max={30}
            />
          </Grid>
        </Grid>
      </Paper>
      
      {/* Forecast Chart */}
      <Card sx={{ mb: 3 }}>
        <CardHeader title="Forecast Analysis" />
        <CardContent>
          <Box sx={{ height: 400 }}>
            <Line 
              data={prepareForecastData()} 
              options={getChartOptions()} 
            />
          </Box>
        </CardContent>
      </Card>
      
      {/* What-If Simulation */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={5}>
          <Card>
            <CardHeader title="What-If Simulation Parameters" />
            <CardContent>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <TextField
                    label="Average Downtime (minutes/day)"
                    type="number"
                    fullWidth
                    value={customParams.downtime}
                    onChange={(e) => setCustomParams({
                      ...customParams,
                      downtime: Number(e.target.value)
                    })}
                    InputProps={{ inputProps: { min: 0 } }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Energy Rate ($/kWh)"
                    type="number"
                    fullWidth
                    value={customParams.energyRate}
                    onChange={(e) => setCustomParams({
                      ...customParams,
                      energyRate: Number(e.target.value)
                    })}
                    InputProps={{ inputProps: { min: 0, step: 0.01 } }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Labor Rate ($/hour)"
                    type="number"
                    fullWidth
                    value={customParams.laborRate}
                    onChange={(e) => setCustomParams({
                      ...customParams,
                      laborRate: Number(e.target.value)
                    })}
                    InputProps={{ inputProps: { min: 0, step: 0.01 } }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Button 
                    variant="contained" 
                    fullWidth 
                    onClick={runSimulation}
                    color="primary"
                  >
                    Run Simulation
                  </Button>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={7}>
          <Card>
            <CardHeader title="Simulation Results" />
            <CardContent>
              {simulationResults ? (
                <Box>
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <Paper variant="outlined" sx={{ p: 2 }}>
                        <Typography variant="subtitle2" color="text.secondary">
                          OEE Improvement
                        </Typography>
                        <Typography variant="h6">
                          {simulationResults.baselineOEE.toFixed(1)}% → {simulationResults.improvedOEE.toFixed(1)}%
                        </Typography>
                        <Typography variant="body2" color="success.main">
                          +{(simulationResults.improvedOEE - simulationResults.baselineOEE).toFixed(1)}%
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Paper variant="outlined" sx={{ p: 2 }}>
                        <Typography variant="subtitle2" color="text.secondary">
                          Cost per Ton Reduction
                        </Typography>
                        <Typography variant="h6">
                          ${simulationResults.baselineCostPerTon.toFixed(2)} → ${simulationResults.improvedCostPerTon.toFixed(2)}
                        </Typography>
                        <Typography variant="body2" color="success.main">
                          -${(simulationResults.baselineCostPerTon - simulationResults.improvedCostPerTon).toFixed(2)}
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Paper variant="outlined" sx={{ p: 2 }}>
                        <Typography variant="subtitle2" color="text.secondary">
                          Monthly Cost Savings
                        </Typography>
                        <Typography variant="h6">
                          ${simulationResults.totalCostSavings.toFixed(2)}
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Paper variant="outlined" sx={{ p: 2 }}>
                        <Typography variant="subtitle2" color="text.secondary">
                          Monthly Energy Savings
                        </Typography>
                        <Typography variant="h6">
                          {simulationResults.totalEnergySavings.toFixed(0)} kWh
                        </Typography>
                        <Typography variant="body2" color="success.main">
                          ${simulationResults.energyCostSavings.toFixed(2)}
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                        Recommendations
                      </Typography>
                      {getRecommendations().map((recommendation, index) => (
                        <Alert severity="info" key={index} sx={{ mb: 1 }}>
                          {recommendation}
                        </Alert>
                      ))}
                    </Grid>
                  </Grid>
                </Box>
              ) : (
                <Typography color="text.secondary" align="center">
                  Run the simulation to see results
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      
      {/* Forecasting Methodology */}
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" gutterBottom>
          Forecasting Methodology
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <Typography variant="body2">
              <strong>Time Series Analysis</strong>: The forecast uses ARIMA (AutoRegressive Integrated Moving Average) modeling to predict future values based on historical patterns.
            </Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="body2">
              <strong>Regression Analysis</strong>: Multiple regression models identify relationships between production factors and outcomes to predict future performance.
            </Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="body2">
              <strong>What-If Simulation</strong>: Allows testing different scenarios by adjusting parameters to see potential impacts on production, costs, and efficiency.
            </Typography>
          </Grid>
        </Grid>
      </Paper>
    </Box>
  );
};

export default ForecastModule;