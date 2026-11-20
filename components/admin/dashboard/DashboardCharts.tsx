"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const CHART_COLORS = [
  "#5E1627", // burgundy
  "#A82D49", // primary
  "#C44362", // primary-hover
  "#D96582", // blush deep
  "#E5C6CE", // blush
  "#9E828A", // muted
];

interface DashboardChartsProps {
  ordersPerDay: Array<{ date: string; count: number }>;
  ordersByStatus: Array<{ status: string; count: number }>;
}

export function DashboardCharts({ ordersPerDay, ordersByStatus }: DashboardChartsProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-line bg-surface p-4 sm:p-6 shadow-luxury-sm">
        <h2 className="mb-4 font-sans text-base font-semibold tracking-wide text-primary">
          Orders (Last 30 Days)
        </h2>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={ordersPerDay}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5C6CE" />
            <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} stroke="#9E828A" />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#9E828A" />
            <Tooltip
              contentStyle={{
                backgroundColor: "#FAF7F5",
                borderColor: "#E5C6CE",
                borderRadius: "0.75rem",
                color: "#1C1416",
              }}
            />
            <Line
              type="monotone"
              dataKey="count"
              stroke="#A82D49"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-4 sm:p-6 shadow-luxury-sm">
        <h2 className="mb-4 font-sans text-base font-semibold tracking-wide text-primary uppercase">
          Orders by Status
        </h2>
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={ordersByStatus}
              dataKey="count"
              nameKey="status"
              cx="50%"
              cy="50%"
              outerRadius={65}
              label={(entry) => `${entry.name}: ${entry.value}`}
            >
              {ordersByStatus.map((_, i) => (
                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "#FAF7F5",
                borderColor: "#E5C6CE",
                borderRadius: "0.75rem",
                color: "#1C1416",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
