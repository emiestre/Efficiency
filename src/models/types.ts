// Production Data Types
export interface ProductionData {
  id: string;
  date: string;
  shift: string;
  department: string;
  productionLine: string;
  productionVolume: number; // in tons or units
  plannedProductionTime: number; // in minutes
  actualRunTime: number; // in minutes
  downtime: number; // in minutes
  plannedStops: number; // in minutes
  totalCount: number; // total units produced
  goodCount: number; // good quality units
  idealCycleTime: number; // ideal time to produce one unit
}

// Costing Data Types
export interface CostingData {
  id: string;
  date: string;
  department: string;
  productionLine: string;
  rawMaterialCost: number;
  laborHours: number;
  laborCostPerHour: number;
  energyCost: number;
  maintenanceCost: number;
  otherCosts: number;
  plannedCostPerTon: number;
  actualProductionVolume: number; // in tons
}

// Power Consumption Types
export interface PowerConsumptionData {
  id: string;
  date: string;
  department: string;
  productionLine: string;
  powerUsage: number; // in kWh
  productionVolume: number; // in tons
  energyCost: number; // total cost
}

// OEE Types
export interface OEEData {
  id: string;
  date: string;
  department: string;
  productionLine: string;
  availability: number; // percentage
  performance: number; // percentage
  quality: number; // percentage
  oee: number; // percentage
}

// Forecast Types
export interface ForecastData {
  date: string;
  costPerTon: number;
  laborCostPerTon: number;
  powerUsagePerTon: number;
  oee: number;
  isActual: boolean; // true for historical data, false for forecasted data
}

// KPI Types
export interface KPIData {
  costPerTon: number;
  laborCostPerTon: number;
  energyPerTon: number; // kWh/ton
  oee: number;
  trend: 'up' | 'down' | 'stable';
  comparedToLastPeriod: number; // percentage change
}

// Dashboard Summary
export interface DashboardSummary {
  dailyProduction: number;
  monthlyProduction: number;
  averageCostPerTon: number;
  averageOEE: number;
  powerEfficiency: number; // kWh/ton
  alerts: Alert[];
}

// Alert Type
export interface Alert {
  id: string;
  type: 'oee' | 'cost' | 'power' | 'production';
  message: string;
  severity: 'low' | 'medium' | 'high';
  date: string;
}