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
import { Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

import { OEEData } from '../models/types';
import { getMockOEEData } from '../services/mockData';

// Register ChartJS components
ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const OEEModule: React.FC = () => {
  const [oeeData, setOeeData] = useState<OEEData[]>([]);
  const [filteredData, setFilteredData] = useState<OEEData[]>([]);
  const [filterDepartment, setFilterDepartment] = useState<string>('');
  const [selectedOEE, setSelectedOEE] = useState<OEEData | null>(null);

  // Load mock data
  useEffect(() => {
    const data = getMockOEEData();
    setOeeData(data);
    setFilteredData(data);
    
    // Set default selected OEE to the most recent one
    if (data.length > 0) {
      const mostRecent = [...data].sort((a, b) => 
        new Date(b.date).getTime() - new Date(a.date).getTime()
      )[0];
      setSelectedOEE(mostRecent);
    }
  }, []);

  // Filter data when filters change
  useEffect(() => {
    let filtered = [...oeeData];
    
    if (filterDepartment) {
      filtered = filtered.filter(item => item.department === filterDepartment);
    }
    
    setFilteredData(filtered);
  }, [filterDepartment, oeeData]);

  // Get unique departments for filter
  const departments = [...new Set(oeeData.map(item => item.department))];

  // Handle row selection
  const handleRowClick = (oee: OEEData) => {
    setSelectedOEE(oee);
  };

  // Prepare OEE breakdown chart data
  const prepareOEEBreakdownData = () => {
    if (!selectedOEE) return { labels: [], datasets: [] };
    
    return {
      labels: ['Availability', 'Performance', 'Quality'],
      datasets: [
        {
          data: [
            selectedOEE.availability * 100,
            selectedOEE.performance * 100,
            selectedOEE.quality * 100,
          ],
          backgroundColor: [
            'rgba(25, 118, 210, 0.6)',
            'rgba(46, 125, 50, 0.6)',
            'rgba(237, 108, 2, 0.6)',
          ],
          borderColor: [
            'rgba(25, 118, 210, 1)',
            'rgba(46, 125, 50, 1)',
            'rgba(237, 108, 2, 1)',
          ],
          borderWidth: 1,
        },
      ],
    };
  };

  // Prepare OEE trend chart data
  const prepareOEETrendData = () => {
    if (filteredData.length === 0) return { labels: [], datasets: [] };
    
    // Group by date and calculate average OEE
    const oeeByDate = filteredData.reduce((acc, item) => {
      if (!acc[item.date]) {
        acc[item.date] = { 
          oee: 0, 
          availability: 0, 
          performance: 0, 
          quality: 0, 
          count: 0 
        };
      }
      acc[item.date].oee += item.oee;
      acc[item.date].availability += item.availability;
      acc[item.date].performance += item.performance;
      acc[item.date].quality += item.quality;
      acc[item.date].count += 1;
      return acc;
    }, {} as Record<string, { oee: number, availability: number, performance: number, quality: number, count: number }>);
    
    // Calculate averages and sort by date
    const sortedDates = Object.keys(oeeByDate).sort();
    const avgOEE = sortedDates.map(date => oeeByDate[date].oee / oeeByDate[date].count * 100);
    const avgAvailability = sortedDates.map(date => oeeByDate[date].availability / oeeByDate[date].count * 100);
    const avgPerformance = sortedDates.map(date => oeeByDate[date].performance / oeeByDate[date].count * 100);
    const avgQuality = sortedDates.map(date => oeeByDate[date].quality / oeeByDate[date].count * 100);
    
    return {
      labels: sortedDates,
      datasets: [
        {
          label: 'OEE',
          data: avgOEE,
          borderColor: 'rgba(75, 192, 192, 1)',
          backgroundColor: 'rgba(75, 192, 192, 0.2)',
          fill: false,
          tension: 0.4,
        },
        {
          label: 'Availability',
          data: avgAvailability,
          borderColor: 'rgba(25, 118, 210, 1)',
          backgroundColor: 'rgba(25, 118, 210, 0.2)',
          fill: false,
          tension: 0.4,
        },
        {
          label: 'Performance',
          data: avgPerformance,
          borderColor: 'rgba(46, 125, 50, 1)',
          backgroundColor: 'rgba(46, 125, 50, 0.2)',
          fill: false,
          tension: 0.4,
        },
        {
          label: 'Quality',
          data: avgQuality,
          borderColor: 'rgba(237, 108, 2, 1)',
          backgroundColor: 'rgba(237, 108, 2, 0.2)',
          fill: false,
          tension: 0.4,
        },
      ],
    };
  };

  // Calculate OEE metrics
  const calculateOEEMetrics = () => {
    if (filteredData.length === 0) {
      return {
        avgOEE: 0,
        avgAvailability: 0,
        avgPerformance: 0,
        avgQuality: 0,
      };
    }
    
    const avgOEE = filteredData.reduce((sum, item) => sum + item.oee, 0) / filteredData.length;
    const avgAvailability = filteredData.reduce((sum, item) => sum + item.availability, 0) / filteredData.length;
    const avgPerformance = filteredData.reduce((sum, item) => sum + item.performance, 0) / filteredData.length;
    const avgQuality = filteredData.reduce((sum, item) => sum + item.quality, 0) / filteredData.length;
    
    return {
      avgOEE,
      avgAvailability,
      avgPerformance,
      avgQuality,
    };
  };

  const metrics = calculateOEEMetrics();

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Typography variant="h4" gutterBottom>
        OEE Module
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
                Average OEE
              </Typography>
              <Typography variant="h4">
                {(metrics.avgOEE * 100).toFixed(1)}%
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Availability
              </Typography>
              <Typography variant="h4">
                {(metrics.avgAvailability * 100).toFixed(1)}%
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Performance
              </Typography>
              <Typography variant="h4">
                {(metrics.avgPerformance * 100).toFixed(1)}%
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Quality
              </Typography>
              <Typography variant="h4">
                {(metrics.avgQuality * 100).toFixed(1)}%
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      
      {/* Charts */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={8}>
          <Card>
            <CardHeader title="OEE Trend Analysis" />
            <CardContent>
              <Box sx={{ height: 300 }}>
                <Line 
                  data={prepareOEETrendData()} 
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                      y: {
                        beginAtZero: true,
                        max: 100,
                        title: {
                          display: true,
                          text: 'Percentage (%)'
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
            <CardHeader title={selectedOEE ? `OEE Breakdown - ${selectedOEE.department}` : 'OEE Breakdown'} />
            <CardContent>
              <Box sx={{ height: 300, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                {selectedOEE ? (
                  <Doughnut 
                    data={prepareOEEBreakdownData()} 
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        tooltip: {
                          callbacks: {
                            label: function(context) {
                              return `${context.label}: ${context.raw}%`;
                            }
                          }
                        }
                      }
                    }} 
                  />
                ) : (
                  <Typography>Select an OEE record to view breakdown</Typography>
                )}
              </Box>
              {selectedOEE && (
                <Box sx={{ mt: 2, textAlign: 'center' }}>
                  <Typography variant="h6">
                    OEE: {(selectedOEE.oee * 100).toFixed(1)}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedOEE.date} - {selectedOEE.productionLine}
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
          <Table stickyHeader aria-label="OEE data table">
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Production Line</TableCell>
                <TableCell align="right">Availability</TableCell>
                <TableCell align="right">Performance</TableCell>
                <TableCell align="right">Quality</TableCell>
                <TableCell align="right">OEE</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredData.slice(0, 10).map((row) => (
                <TableRow 
                  key={row.id} 
                  hover
                  onClick={() => handleRowClick(row)}
                  selected={selectedOEE?.id === row.id}
                  sx={{ cursor: 'pointer' }}
                >
                  <TableCell>{row.date}</TableCell>
                  <TableCell>{row.department}</TableCell>
                  <TableCell>{row.productionLine}</TableCell>
                  <TableCell align="right">{(row.availability * 100).toFixed(1)}%</TableCell>
                  <TableCell align="right">{(row.performance * 100).toFixed(1)}%</TableCell>
                  <TableCell align="right">{(row.quality * 100).toFixed(1)}%</TableCell>
                  <TableCell align="right">{(row.oee * 100).toFixed(1)}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      
      {/* OEE Formula Explanation */}
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" gutterBottom>
          OEE Formula
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <Typography variant="body1">
              <strong>OEE = Availability × Performance × Quality</strong>
            </Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="body2">
              <strong>Availability</strong> = Run time / Planned production time
            </Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="body2">
              <strong>Performance</strong> = (Ideal Cycle Time × Total Count) / Run Time
            </Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="body2">
              <strong>Quality</strong> = Good Count / Total Count
            </Typography>
          </Grid>
        </Grid>
      </Paper>
    </Box>
  );
};

export default OEEModule;