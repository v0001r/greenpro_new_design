export type ProductPerformanceParameterRow = {
  sNo: number;
  category: string;
  parameter: string;
};

export const PRODUCT_PERFORMANCE_PARAMETER_ROWS: ProductPerformanceParameterRow[] = [
  { sNo: 1, category: 'Construction Blocks', parameter: 'Overall Heat Transfer Coefficient - U Value (W/ m 2 K)' },
  { sNo: 2, category: 'Paints & Coatings', parameter: 'Volatile Organic Compounds (VOCs)' },
  {
    sNo: 3,
    category: 'Glass',
    parameter: 'Solar Heat Gain Coefficient (SHGC), Visible Light Transmittance (VLT) and U Value (W/ m 2 K)',
  },
  { sNo: 4, category: 'False Ceiling', parameter: 'Volatile Organic Compounds (VOCs) and Formaldehyde Emissions' },
  {
    sNo: 5,
    category: 'Cleaning Chemicals',
    parameter: 'Volatile Organic Compounds, Flammability, Elimination of Environmental pollutants',
  },
  { sNo: 6, category: 'Insulation', parameter: 'Thermal Conductivity - K Value (W/ m K)' },
  { sNo: 7, category: 'Roofing Sheets', parameter: 'U Value and Solar Reflectance Index (SRI)' },
  { sNo: 8, category: 'Cement', parameter: 'CO2 Emission per ton of cement' },
  { sNo: 9, category: 'Lighting System', parameter: 'Efficacy (Lumens / Watt)' },
  { sNo: 10, category: 'Plumbing Fixtures', parameter: 'Water flow rate (litre per minute)' },
  {
    sNo: 11,
    category: 'Solar Photovoltaic Modules',
    parameter: 'Module Efficiency, Performance Deterioration and Potential-induced Degradation (PID)',
  },
];
