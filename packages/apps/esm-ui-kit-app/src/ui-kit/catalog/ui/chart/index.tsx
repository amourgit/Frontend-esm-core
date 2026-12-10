import React from 'react';
import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts';
import { ChartContainer, type ChartConfig } from '@egen-civitas/ui-kit/components/ui/chart';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart — primitives ChartContainer / ChartTooltip / ChartLegend / ChartStyle
//
//  ChartContainer exige `config` (ChartConfig) et des enfants Recharts : le
//  stub généré le rendait sans props → « Cannot convert undefined or null to
//  object » dans ChartStyle.
// =============================================================================

const chartData = [
  { mois: 'Jan', sessions: 186 },
  { mois: 'Fév', sessions: 305 },
  { mois: 'Mar', sessions: 237 },
  { mois: 'Avr', sessions: 273 },
];

const chartConfig = {
  sessions: { label: 'Sessions', color: 'var(--chart-1, var(--primary))' },
} satisfies ChartConfig;

const ChartDemo: React.FC = () => (
  <ChartContainer config={chartConfig} className="h-48 w-full">
    <BarChart data={chartData}>
      <CartesianGrid vertical={false} />
      <XAxis dataKey="mois" tickLine={false} axisLine={false} tickMargin={8} />
      <Bar dataKey="sessions" fill="var(--color-sessions)" radius={4} />
    </BarChart>
  </ChartContainer>
);

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart',
  description: 'Conteneur de graphiques Recharts — config de couleurs + Tooltips/Légendes shadcn.',
  component: ChartDemo,
  defaultProps: {},
  usage: '<ChartContainer config={…}><BarChart>…</BarChart></ChartContainer>',
  propsDoc: [],
};

export default entry;
