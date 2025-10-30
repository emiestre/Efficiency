import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Paper,
  Card,
  CardContent,
  CardHeader,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
} from '@mui/material';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

import { PowerConsumptionData } from '../models/types';
import { getMockPowerConsumptionData } from '../services/mockData';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const PowerConsumptionModule: React.FC = () => {
  const [powerData, setPowerData] = useState<PowerConsumptionData[]>([]);
  const [filteredData, setFilteredData] = useState<PowerConsumptionData[]>([]);
  const [filterDepartment, setFilterDepartment] = useState<string>('');
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: '',
  });

  // Load mock data
  useEffect(() => {
    const data = getMockPowerConsumptionData();
    setPowerData(data);
    setFilteredData(data);
    
    // Set default date range to last 30 days
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);
    
    setDateRange({
      startDate: thirtyDaysAgo.toISOString().split('T')[0],
      endDate: today.toISOString().split('T')[0],
    });
  }, []);

  // Filter data when filters change
  useEffect(() => {
    let filtered = [...powerData];
    
    if (filterDepartment) {
      filtered = filtered.filter(item => item.department === filterDepartment);
    }
    
    if (dateRange.startDate && dateRange.endDate) {
      filtered = filtered.filter(item => {
        const itemDate = new Date(item.date);
        return itemDate >= new Date(dateRange.startDate) && 
               itemDate <= new Date(dateRange.endDate);
      });
    }
    
    setFilteredData(filtered);
  }, [filterDepartment, dateRange, powerData]);

  // Get unique departments for filter
  const departments = [...new Set(powerData.map(item => item.department))];

  // Calculate power metrics
  const calculatePowerMetrics = () => {
    if (filteredData.length === 0) {
      return {
        totalPowerUsage: 0,
        avgPowerPerTon: 0,
        avgEnergyCostPerTon: 0,
        totalProduction: 0,
      };
    }
    
    let totalPowerUsage = 0;
    let totalProduction = 0;
    let totalEnergyCost = 0;
    
    filteredData.forEach(item => {
      totalPowerUsage += item.powerUsageKwh;
      totalProduction += item.productionVolume;
      totalEnergyCost += item.energyCost;
    });
    
    const avgPowerPerTon = totalProduction > 0 ? totalPowerUsage / totalProduction : 0;
    const avgEnergyCostPerTon = totalProduction > 0 ? totalEnergyCost / totalProduction : 0;
    
    return {
      totalPowerUsage,
      avgPowerPerTon,
      avgEnergyCostPerTon,
      totalProduction,
    };
  };

  // Prepare power usage trend chart data
  const preparePowerTrendData = () => {
    if (filteredData.length === 0) return { labels: [], datasets: [] };
    
    // Group by date and calculate average power per ton
    const powerByDate = filteredData.reduce((acc, item) => {
      if (!acc[item.date]) {
        acc[item.date] = { 
          powerUsage: 0,
          production: 0,
          count: 0 
        };
      }
      
      acc[item.date].powerUsage += item.powerUsageKwh;
      acc[item.date].production += item.productionVolume;
      acc[item.date].count += 1;
      
      return acc;
    }, {} as Record<string, { powerUsage: number, production: number, count: number }>);
    
    // Calculate averages and sort by date
    const sortedDates = Object.keys(powerByDate).sort();
    const powerPerTon = sortedDates.map(date => 
      powerByDate[date].production > 0 ? 
      powerByDate[date].powerUsage / powerByDate[date].production : 0
    );
    
    const totalPowerUsage = sortedDates.map(date => powerByDate[date].powerUsage);
    
    return {
      labels: sortedDates,
      datasets: [
        {
          label: 'Power Usage per Ton (kWh/ton)',
          data: powerPerTon,
          borderColor: 'rgba(46, 125, 50, 1)',
          backgroundColor: 'rgba(46, 125, 50, 0.2)',
          yAxisID: 'y',
          fill: true,
        },
        {
          label: 'Total Power Usage (kWh)',
          data: totalPowerUsage,
          borderColor: 'rgba(25, 118, 210, 1)',
          backgroundColor: 'rgba(25, 118, 210, 0.2)',
          yAxisID: 'y1',
          type: 'bar' as const,
        },
      ],
    };
  };

  // Prepare department comparison chart data
  const prepareDepartmentComparisonData = () => {
    if (powerData.length === 0) return { labels: [], datasets: [] };
    
    // Group by department and calculate average power per ton
    const powerByDepartment = powerData.reduce((acc, item) => {
      if (!acc[item.department]) {
        acc[item.department] = { 
          powerUsage: 0,
          production: 0,
          count: 0 
        };
      }
      
      acc[item.department].powerUsage += item.powerUsageKwh;
      acc[item.department].production += item.productionVolume;
      acc[item.department].count += 1;
      
      return acc;
    }, {} as Record<string, { powerUsage: number, production: number, count: number }>);
    
    const departments = Object.keys(powerByDepartment);
    const powerPerTon = departments.map(dept => 
      powerByDepartment[dept].production > 0 ? 
      powerByDepartment[dept].powerUsage / powerByDepartment[dept].production : 0
    );
    
    return {
      labels: departments,
      datasets: [
        {
          label: 'Power Usage per Ton (kWh/ton)',
          data: powerPerTon,
          backgroundColor: 'rgba(237, 108, 2, 0.6)',
          borderColor: 'rgba(237, 108, 2, 1)',
          borderWidth: 1,
        },
      ],
    };
  };

  const metrics = calculatePowerMetrics();

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Typography variant="h4" gutterBottom>
        Power Consumption Module
      </Typography>
      
      {/* Filters */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Department</InputLabel>
              <Select
                value={filterDepartment}
                label="Department"
                onChange={(e) => setFilterDepartment(e.target.value)}
              >
                <MenuItem value="">All Departments</MenuItem>
                {departments.map((dept) => (
                  <MenuItem key={dept} value={dept}>{dept}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              label="Start Date"
              type="date"
              size="small"
              fullWidth
              value={dateRange.startDate}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              label="End Date"
              type="date"
              size="small"
              fullWidth
              value={dateRange.endDate}
              onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
        </Grid>
      </Paper>
      
      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Total Power Usage
              </Typography>
              <Typography variant="h4">
                {metrics.totalPowerUsage.toLocaleString()} kWh
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Avg. Power per Ton
              </Typography>
              <Typography variant="h4">
                {metrics.avgPowerPerTon.toFixed(2)} kWh/ton
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Avg. Energy Cost per Ton
              </Typography>
              <Typography variant="h4">
                ${metrics.avgEnergyCostPerTon.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Total Production
              </Typography>
              <Typography variant="h4">
                {metrics.totalProduction.toFixed(1)} tons
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      
      {/* Charts */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12}>
          <Card>
            <CardHeader title="Power Usage Trend" />
            <CardContent>
              <Box sx={{ height: 400 }}>
                <Line 
                  data={preparePowerTrendData()} 
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: {
                      mode: 'index' as const,
                      intersect: false,
                    },
                    scales: {
                      y: {
                        type: 'linear' as const,
                        display: true,
                        position: 'left' as const,
                        title: {
                          display: true,
                          text: 'kWh/ton'
                        }
                      },
                      y1: {
                        type: 'linear' as const,
                        display: true,
                        position: 'right' as const,
                        grid: {
                          drawOnChartArea: false,
                        },
                        title: {
                          display: true,
                          text: 'Total kWh'
                        }
                      },
                    }
                  }} 
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardHeader title="Power Efficiency by Department" />
            <CardContent>
              <Box sx={{ height: 300 }}>
                <Bar 
                  data={prepareDepartmentComparisonData()} 
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                      y: {
                        beginAtZero: true,
                        title: {
                          display: true,
                          text: 'kWh/ton'
                        }
                      }
                    }
                  }} 
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardHeader title="Energy Cost Analysis" />
            <CardContent>
              <Box sx={{ height: 300 }}>
                <Typography variant="h6" align="center" sx={{ mb: 2 }}>
                  Energy Cost Breakdown
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography variant="body2" color="text.secondary">
                          Average Energy Cost
                        </Typography>
                        <Typography variant="h5">
                          ${(metrics.avgEnergyCostPerTon * metrics.totalProduction / filteredData.length).toFixed(2)}/day
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography variant="body2" color="text.secondary">
                          Energy Cost per kWh
                        </Typography>
                        <Typography variant="h5">
                          ${metrics.totalPowerUsage > 0 ? 
                            (metrics.avgEnergyCostPerTon * metrics.totalProduction / metrics.totalPowerUsage).toFixed(4) : 
                            '0.00'}/kWh
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="body2" sx={{ mt: 2 }}>
                      Improving power efficiency by 10% could save approximately:
                    </Typography>
                    <Typography variant="h6" color="success.main">
                      ${(metrics.avgEnergyCostPerTon * metrics.totalProduction * 0.1).toFixed(2)}
                    </Typography>
                  </Grid>
                </Grid>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      
      {/* Data Table */}
      <Paper sx={{ width: '100%', overflow: 'hidden' }}>
        <TableContainer sx={{ maxHeight: 440 }}>
          <Table stickyHeader aria-label="power consumption data table">
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Production Line</TableCell>
                <TableCell align="right">Power Usage (kWh)</TableCell>
                <TableCell align="right">Production (tons)</TableCell>
                <TableCell align="right">kWh/ton</TableCell>
                <TableCell align="right">Energy Cost ($)</TableCell>
                <TableCell align="right">Energy Cost/ton ($)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredData.slice(0, 10).map((row) => {
                const kwhPerTon = row.productionVolume > 0 ? row.powerUsageKwh / row.productionVolume : 0;
                const energyCostPerTon = row.productionVolume > 0 ? row.energyCost / row.productionVolume : 0;
                
                return (
                  <TableRow key={row.id} hover>
                    <TableCell>{row.date}</TableCell>
                    <TableCell>{row.department}</TableCell>
                    <TableCell>{row.productionLine}</TableCell>
                    <TableCell align="right">{row.powerUsageKwh.toLocaleString()}</TableCell>
                    <TableCell align="right">{row.productionVolume.toFixed(1)}</TableCell>
                    <TableCell align="right">{kwhPerTon.toFixed(2)}</TableCell>
                    <TableCell align="right">${row.energyCost.toFixed(2)}</TableCell>
                    <TableCell align="right">${energyCostPerTon.toFixed(2)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      
      {/* Energy Efficiency Tips */}
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" gutterBottom>
          Energy Efficiency Formulas & Tips
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <Typography variant="body2">
              <strong>Power per Ton</strong> = Total Power Usage (kWh) / Production Volume (tons)
            </Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="body2">
              <strong>Energy Cost per Ton</strong> = Total Energy Cost ($) / Production Volume (tons)
            </Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="body2">
              <strong>Tip:</strong> Reducing idle time by 15% can decrease energy consumption by up to 10%
            </Typography>
          </Grid>
        </Grid>
      </Paper>
    </Box>
  );
};

export default PowerConsumptionModule;