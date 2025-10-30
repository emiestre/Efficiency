import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Card,
  CardContent,
  CardHeader,
} from '@mui/material';
import { Add, Edit, Delete } from '@mui/icons-material';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

import { ProductionData } from '../models/types';
import { getMockProductionData } from '../services/mockData';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const ProductionDataPage: React.FC = () => {
  const [productionData, setProductionData] = useState<ProductionData[]>([]);
  const [filteredData, setFilteredData] = useState<ProductionData[]>([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [currentData, setCurrentData] = useState<ProductionData | null>(null);
  const [filterDepartment, setFilterDepartment] = useState<string>('');
  const [filterDate, setFilterDate] = useState<string>('');

  // Load mock data
  useEffect(() => {
    const data = getMockProductionData();
    setProductionData(data);
    setFilteredData(data);
  }, []);

  // Filter data when filters change
  useEffect(() => {
    let filtered = [...productionData];
    
    if (filterDepartment) {
      filtered = filtered.filter(item => item.department === filterDepartment);
    }
    
    if (filterDate) {
      filtered = filtered.filter(item => item.date === filterDate);
    }
    
    setFilteredData(filtered);
  }, [filterDepartment, filterDate, productionData]);

  // Get unique departments for filter
  const departments = [...new Set(productionData.map(item => item.department))];
  
  // Get unique dates for filter
  const dates = [...new Set(productionData.map(item => item.date))].sort();

  // Handle dialog open for new entry
  const handleAddNew = () => {
    setCurrentData({
      id: `prod-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      shift: '',
      department: '',
      productionLine: '',
      productionVolume: 0,
      plannedProductionTime: 480, // Default 8 hours in minutes
      actualRunTime: 0,
      downtime: 0,
      plannedStops: 0,
      totalCount: 0,
      goodCount: 0,
      idealCycleTime: 0.8, // Default value
    });
    setOpenDialog(true);
  };

  // Handle dialog open for edit
  const handleEdit = (data: ProductionData) => {
    setCurrentData({ ...data });
    setOpenDialog(true);
  };

  // Handle dialog close
  const handleClose = () => {
    setOpenDialog(false);
    setCurrentData(null);
  };

  // Handle form submission
  const handleSubmit = () => {
    if (!currentData) return;
    
    if (productionData.find(item => item.id === currentData.id)) {
      // Update existing
      setProductionData(productionData.map(item => 
        item.id === currentData.id ? currentData : item
      ));
    } else {
      // Add new
      setProductionData([...productionData, currentData]);
    }
    
    handleClose();
  };

  // Handle delete
  const handleDelete = (id: string) => {
    setProductionData(productionData.filter(item => item.id !== id));
  };

  // Handle form field changes
  const handleChange = (field: keyof ProductionData, value: any) => {
    if (!currentData) return;
    
    setCurrentData({
      ...currentData,
      [field]: value
    });
  };

  // Prepare chart data
  const prepareChartData = () => {
    // Group by department and calculate total production
    const departmentProduction = filteredData.reduce((acc, item) => {
      if (!acc[item.department]) {
        acc[item.department] = 0;
      }
      acc[item.department] += item.productionVolume;
      return acc;
    }, {} as Record<string, number>);
    
    return {
      labels: Object.keys(departmentProduction),
      datasets: [
        {
          label: 'Production Volume (tons)',
          data: Object.values(departmentProduction),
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

  // Calculate production metrics
  const calculateMetrics = () => {
    if (filteredData.length === 0) {
      return {
        totalProduction: 0,
        avgRuntime: 0,
        avgDowntime: 0,
        avgQuality: 0,
      };
    }
    
    const totalProduction = filteredData.reduce((sum, item) => sum + item.productionVolume, 0);
    const avgRuntime = filteredData.reduce((sum, item) => sum + item.actualRunTime, 0) / filteredData.length;
    const avgDowntime = filteredData.reduce((sum, item) => sum + item.downtime, 0) / filteredData.length;
    const totalCount = filteredData.reduce((sum, item) => sum + item.totalCount, 0);
    const goodCount = filteredData.reduce((sum, item) => sum + item.goodCount, 0);
    const avgQuality = totalCount > 0 ? (goodCount / totalCount) * 100 : 0;
    
    return {
      totalProduction,
      avgRuntime,
      avgDowntime,
      avgQuality,
    };
  };

  const metrics = calculateMetrics();

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Typography variant="h4" gutterBottom>
        Production Data Module
      </Typography>
      
      {/* Filters and Actions */}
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
            <FormControl fullWidth size="small">
              <InputLabel>Date</InputLabel>
              <Select
                value={filterDate}
                label="Date"
                onChange={(e) => setFilterDate(e.target.value)}
              >
                <MenuItem value="">All Dates</MenuItem>
                {dates.map((date) => (
                  <MenuItem key={date} value={date}>{date}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Button 
              variant="contained" 
              startIcon={<Add />}
              onClick={handleAddNew}
              fullWidth
            >
              Add Production Data
            </Button>
          </Grid>
        </Grid>
      </Paper>
      
      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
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
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Avg. Runtime
              </Typography>
              <Typography variant="h4">
                {metrics.avgRuntime.toFixed(0)} min
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Avg. Downtime
              </Typography>
              <Typography variant="h4">
                {metrics.avgDowntime.toFixed(0)} min
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Avg. Quality Rate
              </Typography>
              <Typography variant="h4">
                {metrics.avgQuality.toFixed(1)}%
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      
      {/* Chart */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12}>
          <Card>
            <CardHeader title="Production by Department" />
            <CardContent>
              <Box sx={{ height: 300 }}>
                <Bar 
                  data={prepareChartData()} 
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                  }} 
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      
      {/* Data Table */}
      <Paper sx={{ width: '100%', overflow: 'hidden' }}>
        <TableContainer sx={{ maxHeight: 440 }}>
          <Table stickyHeader aria-label="production data table">
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Shift</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Production Line</TableCell>
                <TableCell align="right">Volume (tons)</TableCell>
                <TableCell align="right">Runtime (min)</TableCell>
                <TableCell align="right">Downtime (min)</TableCell>
                <TableCell align="right">Quality Rate</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredData.slice(0, 10).map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>{row.date}</TableCell>
                  <TableCell>{row.shift}</TableCell>
                  <TableCell>{row.department}</TableCell>
                  <TableCell>{row.productionLine}</TableCell>
                  <TableCell align="right">{row.productionVolume.toFixed(1)}</TableCell>
                  <TableCell align="right">{row.actualRunTime}</TableCell>
                  <TableCell align="right">{row.downtime}</TableCell>
                  <TableCell align="right">
                    {row.totalCount > 0 ? ((row.goodCount / row.totalCount) * 100).toFixed(1) : 0}%
                  </TableCell>
                  <TableCell>
                    <Button 
                      size="small" 
                      startIcon={<Edit />} 
                      onClick={() => handleEdit(row)}
                    >
                      Edit
                    </Button>
                    <Button 
                      size="small" 
                      color="error" 
                      startIcon={<Delete />}
                      onClick={() => handleDelete(row.id)}
                    >
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      
      {/* Add/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleClose} maxWidth="md" fullWidth>
        <DialogTitle>
          {currentData?.id.startsWith('prod-') ? 'Edit Production Data' : 'Add Production Data'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Date"
                type="date"
                fullWidth
                value={currentData?.date || ''}
                onChange={(e) => handleChange('date', e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Shift</InputLabel>
                <Select
                  value={currentData?.shift || ''}
                  label="Shift"
                  onChange={(e) => handleChange('shift', e.target.value)}
                >
                  <MenuItem value="Morning">Morning</MenuItem>
                  <MenuItem value="Evening">Evening</MenuItem>
                  <MenuItem value="Night">Night</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Department</InputLabel>
                <Select
                  value={currentData?.department || ''}
                  label="Department"
                  onChange={(e) => handleChange('department', e.target.value)}
                >
                  <MenuItem value="Milling">Milling</MenuItem>
                  <MenuItem value="Packaging">Packaging</MenuItem>
                  <MenuItem value="Assembly">Assembly</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Production Line"
                fullWidth
                value={currentData?.productionLine || ''}
                onChange={(e) => handleChange('productionLine', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Production Volume (tons)"
                type="number"
                fullWidth
                value={currentData?.productionVolume || ''}
                onChange={(e) => handleChange('productionVolume', Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Planned Production Time (min)"
                type="number"
                fullWidth
                value={currentData?.plannedProductionTime || ''}
                onChange={(e) => handleChange('plannedProductionTime', Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                label="Actual Runtime (min)"
                type="number"
                fullWidth
                value={currentData?.actualRunTime || ''}
                onChange={(e) => handleChange('actualRunTime', Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                label="Downtime (min)"
                type="number"
                fullWidth
                value={currentData?.downtime || ''}
                onChange={(e) => handleChange('downtime', Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                label="Planned Stops (min)"
                type="number"
                fullWidth
                value={currentData?.plannedStops || ''}
                onChange={(e) => handleChange('plannedStops', Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                label="Total Count (units)"
                type="number"
                fullWidth
                value={currentData?.totalCount || ''}
                onChange={(e) => handleChange('totalCount', Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                label="Good Count (units)"
                type="number"
                fullWidth
                value={currentData?.goodCount || ''}
                onChange={(e) => handleChange('goodCount', Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                label="Ideal Cycle Time (min/unit)"
                type="number"
                fullWidth
                value={currentData?.idealCycleTime || ''}
                onChange={(e) => handleChange('idealCycleTime', Number(e.target.value))}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ProductionDataPage;