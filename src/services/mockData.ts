import { 
  ProductionData, 
  CostingData, 
  PowerConsumptionData, 
  OEEData, 
  ForecastData,
  KPIData,
  DashboardSummary
} from '../models/types';

// Helper to generate dates for the last n days
const generateDates = (days: number): string[] => {
  const dates: string[] = [];
  const today = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    dates.push(date.toISOString().split('T')[0]);
  }
  
  return dates;
};

// Generate mock production data
export const getMockProductionData = (): ProductionData[] => {
  const dates = generateDates(30);
  const departments = ['Milling', 'Packaging', 'Assembly'];
  const shifts = ['Morning', 'Evening', 'Night'];
  
  return dates.flatMap(date => 
    departments.flatMap(department => 
      shifts.map((shift, index) => {
        const baseProduction = department === 'Milling' ? 120 : department === 'Packaging' ? 100 : 80;
        const variance = Math.random() * 20 - 10; // -10 to +10
        const productionVolume = Math.max(baseProduction + variance, 50);
        
        const plannedProductionTime = 480; // 8 hours in minutes
        const downtimeBase = department === 'Milling' ? 30 : department === 'Packaging' ? 45 : 60;
        const downtime = Math.max(downtimeBase + Math.random() * 30 - 15, 10);
        const plannedStops = 30;
        const actualRunTime = plannedProductionTime - downtime - plannedStops;
        
        const totalCount = Math.round(productionVolume * 10); // Assuming 10 units per ton
        const qualityRate = 0.92 + Math.random() * 0.08; // 92% to 100%
        const goodCount = Math.round(totalCount * qualityRate);
        
        return {
          id: `prod-${date}-${department}-${shift}`,
          date,
          shift,
          department,
          productionLine: `${department} Line ${index + 1}`,
          productionVolume,
          plannedProductionTime,
          actualRunTime,
          downtime,
          plannedStops,
          totalCount,
          goodCount,
          idealCycleTime: 0.8 // minutes per unit
        };
      })
    )
  );
};

// Generate mock costing data
export const getMockCostingData = (): CostingData[] => {
  const dates = generateDates(30);
  const departments = ['Milling', 'Packaging', 'Assembly'];
  
  return dates.flatMap(date => 
    departments.map((department, index) => {
      const baseRawMaterialCost = department === 'Milling' ? 5000 : department === 'Packaging' ? 3000 : 4000;
      const variance = Math.random() * 1000 - 500; // -500 to +500
      const rawMaterialCost = Math.max(baseRawMaterialCost + variance, 2000);
      
      const baseLaborHours = department === 'Milling' ? 80 : department === 'Packaging' ? 120 : 100;
      const laborHours = Math.max(baseLaborHours + Math.random() * 20 - 10, 50);
      
      const laborCostPerHour = 25;
      const energyCost = Math.max(1000 + Math.random() * 500 - 250, 500);
      const maintenanceCost = Math.max(500 + Math.random() * 300 - 150, 200);
      const otherCosts = Math.max(300 + Math.random() * 200 - 100, 100);
      
      const baseProduction = department === 'Milling' ? 120 : department === 'Packaging' ? 100 : 80;
      const productionVariance = Math.random() * 20 - 10;
      const actualProductionVolume = Math.max(baseProduction + productionVariance, 50);
      
      const totalCost = rawMaterialCost + (laborHours * laborCostPerHour) + energyCost + maintenanceCost + otherCosts;
      const plannedCostPerTon = Math.round((totalCost / actualProductionVolume) * 0.95); // Planned is 5% less than actual
      
      return {
        id: `cost-${date}-${department}`,
        date,
        department,
        productionLine: `${department} Line ${index + 1}`,
        rawMaterialCost,
        laborHours,
        laborCostPerHour,
        energyCost,
        maintenanceCost,
        otherCosts,
        plannedCostPerTon,
        actualProductionVolume
      };
    })
  );
};

// Generate mock power consumption data
export const getMockPowerConsumptionData = (): PowerConsumptionData[] => {
  const dates = generateDates(30);
  const departments = ['Milling', 'Packaging', 'Assembly'];
  
  return dates.flatMap(date => 
    departments.map((department, index) => {
      const basePowerUsage = department === 'Milling' ? 5000 : department === 'Packaging' ? 3000 : 2000;
      const variance = Math.random() * 1000 - 500;
      const powerUsage = Math.max(basePowerUsage + variance, 1000);
      
      const baseProduction = department === 'Milling' ? 120 : department === 'Packaging' ? 100 : 80;
      const productionVariance = Math.random() * 20 - 10;
      const productionVolume = Math.max(baseProduction + productionVariance, 50);
      
      const energyCost = powerUsage * 0.12; // $0.12 per kWh
      
      return {
        id: `power-${date}-${department}`,
        date,
        department,
        productionLine: `${department} Line ${index + 1}`,
        powerUsage,
        productionVolume,
        energyCost
      };
    })
  );
};

// Generate mock OEE data
export const getMockOEEData = (): OEEData[] => {
  const dates = generateDates(30);
  const departments = ['Milling', 'Packaging', 'Assembly'];
  
  return dates.flatMap(date => 
    departments.map((department, index) => {
      // Base values differ by department
      const baseAvailability = department === 'Milling' ? 0.85 : department === 'Packaging' ? 0.88 : 0.82;
      const basePerformance = department === 'Milling' ? 0.90 : department === 'Packaging' ? 0.85 : 0.88;
      const baseQuality = department === 'Milling' ? 0.95 : department === 'Packaging' ? 0.98 : 0.92;
      
      // Add some random variation
      const availability = Math.min(Math.max(baseAvailability + (Math.random() * 0.1 - 0.05), 0.7), 1);
      const performance = Math.min(Math.max(basePerformance + (Math.random() * 0.1 - 0.05), 0.7), 1);
      const quality = Math.min(Math.max(baseQuality + (Math.random() * 0.05 - 0.025), 0.8), 1);
      
      // Calculate OEE
      const oee = availability * performance * quality;
      
      return {
        id: `oee-${date}-${department}`,
        date,
        department,
        productionLine: `${department} Line ${index + 1}`,
        availability,
        performance,
        quality,
        oee
      };
    })
  );
};

// Generate mock forecast data
export const getMockForecastData = (): ForecastData[] => {
  const historicalDates = generateDates(30);
  const forecastDates = Array.from({ length: 10 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + i + 1);
    return date.toISOString().split('T')[0];
  });
  
  const allDates = [...historicalDates, ...forecastDates];
  
  return allDates.map((date, index) => {
    const isActual = index < historicalDates.length;
    
    // Base values with slight upward trend for forecasts
    const trendFactor = isActual ? 0 : (index - historicalDates.length + 1) * 0.01;
    
    // Add some random variation
    const baseCostPerTon = 120;
    const baseLaborCostPerTon = 40;
    const basePowerUsagePerTon = 30;
    const baseOEE = 0.85;
    
    const randomFactor = isActual ? Math.random() * 0.2 - 0.1 : Math.random() * 0.1 - 0.05;
    
    return {
      date,
      costPerTon: Math.max(baseCostPerTon * (1 - trendFactor) * (1 + randomFactor), 100),
      laborCostPerTon: Math.max(baseLaborCostPerTon * (1 - trendFactor) * (1 + randomFactor), 30),
      powerUsagePerTon: Math.max(basePowerUsagePerTon * (1 - trendFactor) * (1 + randomFactor), 25),
      oee: Math.min(baseOEE * (1 + trendFactor) * (1 + randomFactor * 0.5), 1),
      isActual
    };
  });
};

// Generate KPI data
export const getMockKPIData = (): KPIData => {
  const costPerTon = 118.5;
  const laborCostPerTon = 38.2;
  const energyPerTon = 28.7;
  const oee = 0.87;
  
  // Random trend direction
  const trends = ['up', 'down', 'stable'] as const;
  const trend = trends[Math.floor(Math.random() * trends.length)];
  
  // Random comparison percentage
  const comparedToLastPeriod = trend === 'up' ? Math.random() * 10 : 
                              trend === 'down' ? -Math.random() * 10 : 
                              Math.random() * 2 - 1;
  
  return {
    costPerTon,
    laborCostPerTon,
    energyPerTon,
    oee,
    trend,
    comparedToLastPeriod
  };
};

// Generate dashboard summary
export const getMockDashboardSummary = (): DashboardSummary => {
  return {
    dailyProduction: 350,
    monthlyProduction: 9500,
    averageCostPerTon: 118.5,
    averageOEE: 0.87,
    powerEfficiency: 28.7,
    alerts: [
      {
        id: 'alert-1',
        type: 'oee',
        message: 'OEE below threshold in Milling Line 2',
        severity: 'high',
        date: new Date().toISOString()
      },
      {
        id: 'alert-2',
        type: 'cost',
        message: 'Cost per ton increased by 5% in Packaging',
        severity: 'medium',
        date: new Date().toISOString()
      },
      {
        id: 'alert-3',
        type: 'power',
        message: 'Power consumption spike in Assembly Line 1',
        severity: 'low',
        date: new Date().toISOString()
      }
    ]
  };
};