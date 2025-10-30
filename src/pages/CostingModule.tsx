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
} from '@mui/material';
import { Bar, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

import { CostingData } from '../models/types';
import { getMockCostingData } from '../services/mockData';

// Register ChartJS components
ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const CostingModule: React.FC = () => {
  const [costingData, setCostingData] = useState<CostingData[]>([]);
  const [filteredData, setFilteredData] = useState<CostingData[]>([]);
  const [filterDepartment, setFilterDepartment] = useState<string>('');
  const [selectedCost, setSelectedCost] = useState<CostingData | null>(null);

  // Load mock data
  useEffect(() => {
    const data = getMockCostingData();
    setCostingData(data);
    setFilteredData(data);
    
    // Set default selected cost to the most recent one
    if (data.length > 0) {
      const mostRecent = [...data].sort((a, b) => 
        new Date(b.date).getTime() - new Date(a.date).getTime()
      )[0];
      setSelectedCost(mostRecent);
    }
  }, []);

  // Filter data when filters change
  useEffect(() => {
    let filtered = [...costingData];
    
    if (filterDepartment) {
      filtered = filtered.filter(item => item.department === filterDepartment);
    }
    
    setFilteredData(filtered);
  }, [filterDepartment, costingData]);

  // Get unique departments for filter
  const departments = [...new Set(costingData.map(item => item.department))];

  // Handle row selection
  const handleRowClick = (cost: CostingData) => {
    setSelectedCost(cost);
  };

  // Calculate total cost and cost per ton
  const calculateCostMetrics = (data: CostingData) => {
    const totalCost = data.rawMaterialCost + 
                     (data.laborHours * data.laborCostPerHour) + 
                     data.energyCost + 
                     data.maintenanceCost + 
                     data.otherCosts;
    
    const costPerTon = totalCost / data.actualProductionVolume;
    const laborCostPerTon = (data.laborHours * data.laborCostPerHour) / data.actualProductionVolume;
    const rawMaterialCostPerTon = data.rawMaterialCost / data.actualProductionVolume;
    const energyCostPerTon = data.energyCost / data.actualProductionVolume;
    const maintenanceCostPerTon = data.maintenanceCost / data.actualProductionVolume;
    const otherCostsPerTon = data.otherCosts / data.actualProductionVolume;
    
    const variance = ((costPerTon - data.plannedCostPerTon) / data.plannedCostPerTon) * 100;
    
    return {
      totalCost,
      costPerTon,
      laborCostPerTon,
      rawMaterialCostPerTon,
      energyCostPerTon,
      maintenanceCostPerTon,
      otherCostsPerTon,
      variance
    };
  };

  // Prepare cost breakdown chart data
  const prepareCostBreakdownData = () => {
    if (!selectedCost) return { labels: [], datasets: [] };
    
    const metrics = calculateCostMetrics(selectedCost);
    
    return {
      labels: ['Raw Materials', 'Labor', 'Energy', 'Maintenance', 'Other'],
      datasets: [
        {
          data: [
            selectedCost.rawMaterialCost,
            selectedCost.laborHours * selectedCost.laborCostPerHour,
            selectedCost.energyCost,
            selectedCost.maintenanceCost,
            selectedCost.otherCosts,
          ],
          backgroundColor: [
            'rgba(25, 118, 210, 0.6)',
            'rgba(46, 125, 50, 0.6)',
            'rgba(237, 108, 2, 0.6)',
            'rgba(156, 39, 176, 0.6)',
            'rgba(244, 67, 54, 0.6)',
          ],
          borderColor: [
            'rgba(25, 118, 210, 1)',
            'rgba(46, 125, 50, 1)',
            'rgba(237, 108, 2, 1)',
            'rgba(156, 39, 176, 1)',
            'rgba(244, 67, 54, 1)',
          ],
          borderWidth: 1,
        },
      ],
    };
  };

  // Prepare cost per ton trend chart data
  const prepareCostTrendData = () => {
    if (filteredData.length === 0) return { labels: [], datasets: [] };
    
    // Group by date and calculate average cost per ton
    const costByDate = filteredData.reduce((acc, item) => {
      if (!acc[item.date]) {
        acc[item.date] = { 
          actual: 0,
          planned: 0,
          count: 0 
        };
      }
      
      const metrics = calculateCostMetrics(item);
      acc[item.date].actual += metrics.costPerTon;
      acc[item.date].planned += item.plannedCostPerTon;
      acc[item.date].count += 1;
      
      return acc;
    }, {} as Record<string, { actual: number, planned: number, count: number }>);
    
    // Calculate averages and sort by date
    const sortedDates = Object.keys(costByDate).sort();
    const avgActualCost = sortedDates.map(date => costByDate[date].actual / costByDate[date].count);
    const avgPlannedCost = sortedDates.map(date => costByDate[date].planned / costByDate[date].count);
    
    return {
      labels: sortedDates,
      datasets: [
        {
          label: 'Actual Cost per Ton',
          data: avgActualCost,
          backgroundColor: 'rgba(244, 67, 54, 0.6)',
          borderColor: 'rgba(244, 67, 54, 1)',
          borderWidth: 1,
        },
        {
          label: 'Planned Cost per Ton',
          data: avgPlannedCost,
          backgroundColor: 'rgba(25, 118, 210, 0.6)',
          borderColor: 'rgba(25, 118, 210, 1)',
          borderWidth: 1,
        },
      ],
    };
  };

  // Calculate overall cost metrics
  const calculateOverallMetrics = () => {
    if (filteredData.length === 0) {
      return {
        avgCostPerTon: 0,
        avgLaborCostPerTon: 0,
        avgVariance: 0,
        totalProduction: 0,
      };
    }
    
    let totalCost = 0;
    let totalLaborCost = 0;
    let totalPlannedCost = 0;
    let totalProduction = 0;
    
    filteredData.forEach(item => {
      const itemTotalCost = item.rawMaterialCost + 
                          (item.laborHours * item.laborCostPerHour) + 
                          item.energyCost + 
                          item.maintenanceCost + 
                          item.otherCosts;
      
      totalCost += itemTotalCost;
      totalLaborCost += (item.laborHours * item.laborCostPerHour);
      totalPlannedCost += (item.plannedCostPerTon * item.actualProductionVolume);
      totalProduction += item.actualProductionVolume;
    });
    
    const avgCostPerTon = totalProduction > 0 ? totalCost / totalProduction : 0;
    const avgLaborCostPerTon = totalProduction > 0 ? totalLaborCost / totalProduction : 0;
    const avgVariance = totalPlannedCost > 0 ? ((totalCost - totalPlannedCost) / totalPlannedCost) * 100 : 0;
    
    return {
      avgCostPerTon,
      avgLaborCostPerTon,
      avgVariance,
      totalProduction,
    };
  };

  const metrics = calculateOverallMetrics();

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Typography variant="h4" gutterBottom>
        Costing Module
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
        </Grid>
      </Paper>
      
      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Avg. Cost per Ton
              </Typography>
              <Typography variant="h4">
                ${metrics.avgCostPerTon.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Avg. Labor Cost per Ton
              </Typography>
              <Typography variant="h4">
                ${metrics.avgLaborCostPerTon.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Cost Variance
              </Typography>
              <Typography variant="h4" color={metrics.avgVariance > 0 ? 'error.main' : 'success.main'}>
                {metrics.avgVariance > 0 ? '+' : ''}{metrics.avgVariance.toFixed(1)}%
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
        <Grid item xs={12} md={8}>
          <Card>
            <CardHeader title="Cost per Ton Trend (Actual vs Planned)" />
            <CardContent>
              <Box sx={{ height: 300 }}>
                <Bar 
                  data={prepareCostTrendData()} 
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                      y: {
                        beginAtZero: false,
                        title: {
                          display: true,
                          text: 'Cost per Ton ($)'
                        }
                      }
                    }
                  }} 
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card>
            <CardHeader title={selectedCost ? `Cost Breakdown - ${selectedCost.department}` : 'Cost Breakdown'} />
            <CardContent>
              <Box sx={{ height: 300, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                {selectedCost ? (
                  <Pie 
                    data={prepareCostBreakdownData()} 
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        tooltip: {
                          callbacks: {
                            label: function(context) {
                              const value = context.raw as number;
                              const total = (context.dataset.data as number[]).reduce((a, b) => (a as number) + (b as number), 0) as number;
                              const percentage = ((value / total) * 100).toFixed(1);
                              return `${context.label}: $${value.toFixed(2)} (${percentage}%)`;
                            }
                          }
                        }
                      }
                    }} 
                  />
                ) : (
                  <Typography>Select a cost record to view breakdown</Typography>
                )}
              </Box>
              {selectedCost && (
                <Box sx={{ mt: 2, textAlign: 'center' }}>
                  <Typography variant="h6">
                    Total Cost: ${calculateCostMetrics(selectedCost).totalCost.toFixed(2)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedCost.date} - {selectedCost.productionLine}
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      
      {/* Data Table */}
      <Paper sx={{ width: '100%', overflow: 'hidden' }}>
        <TableContainer sx={{ maxHeight: 440 }}>
          <Table stickyHeader aria-label="costing data table">
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Production Line</TableCell>
                <TableCell align="right">Raw Material ($)</TableCell>
                <TableCell align="right">Labor ($)</TableCell>
                <TableCell align="right">Energy ($)</TableCell>
                <TableCell align="right">Cost/Ton ($)</TableCell>
                <TableCell align="right">Planned Cost/Ton ($)</TableCell>
                <TableCell align="right">Variance (%)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredData.slice(0, 10).map((row) => {
                const metrics = calculateCostMetrics(row);
                return (
                  <TableRow 
                    key={row.id} 
                    hover
                    onClick={() => handleRowClick(row)}
                    selected={selectedCost?.id === row.id}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell>{row.date}</TableCell>
                    <TableCell>{row.department}</TableCell>
                    <TableCell>{row.productionLine}</TableCell>
                    <TableCell align="right">${row.rawMaterialCost.toFixed(2)}</TableCell>
                    <TableCell align="right">${(row.laborHours * row.laborCostPerHour).toFixed(2)}</TableCell>
                    <TableCell align="right">${row.energyCost.toFixed(2)}</TableCell>
                    <TableCell align="right">${metrics.costPerTon.toFixed(2)}</TableCell>
                    <TableCell align="right">${row.plannedCostPerTon.toFixed(2)}</TableCell>
                    <TableCell 
                      align="right"
                      sx={{ 
                        color: metrics.variance > 0 ? 'error.main' : 'success.main',
                        fontWeight: 'bold'
                      }}
                    >
                      {metrics.variance > 0 ? '+' : ''}{metrics.variance.toFixed(1)}%
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      
      {/* Cost Analysis Explanation */}
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" gutterBottom>
          Cost Analysis Formulas
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <Typography variant="body2">
              <strong>Cost per Ton</strong> = Total Cost / Production Volume
            </Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="body2">
              <strong>Labor Cost per Ton</strong> = (Labor Hours × Labor Rate) / Production Volume
            </Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="body2">
              <strong>Variance</strong> = ((Actual Cost - Planned Cost) / Planned Cost) × 100%
            </Typography>
          </Grid>
        </Grid>
      </Paper>
    </Box>
  );
};

export default CostingModule;