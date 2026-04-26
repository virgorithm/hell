import React from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip
);

const DEFAULT_COLORS = {
  border: 'rgb(14, 116, 144)',
  fill: 'rgba(14, 116, 144, 0.12)',
};

const PredictionChart = ({ labels = [], values = [], label = 'Forecast', colors = DEFAULT_COLORS, valueSuffix = '' }) => {
  const chartData = {
    labels,
    datasets: [
      {
        label,
        data: values,
        borderColor: colors.border,
        backgroundColor: colors.fill,
        fill: true,
        tension: 0.35,
        pointRadius: 3,
        pointHoverRadius: 4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context) => `${context.dataset.label}: ${context.parsed.y}${valueSuffix}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
      },
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(148, 163, 184, 0.18)',
        },
      },
    },
  };

  return (
    <div className="h-40">
      <Line data={chartData} options={options} />
    </div>
  );
};

export default PredictionChart;
