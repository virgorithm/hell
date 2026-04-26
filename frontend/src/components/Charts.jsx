import React, { useEffect, useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import api from '../api';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement
);

const Charts = () => {
  const [data, setData] = useState([]);

  useEffect(() => {
    api.get('/performance/', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('access')}`
      }
    })
      .then(res => setData(res.data))
      .catch(err => console.log(err));
  }, []);

  const labels = data.map(d => d.cdc_name || d.cdc);
  const scores = data.map(d => d.overall_score);

  const chartData = {
    labels,
    datasets: [
      {
        label: 'Performance Score',
        data: scores,
        backgroundColor: '#2f80ed',
        borderColor: '#2f80ed',
        tension: 0.35,
        fill: true,
        pointBackgroundColor: '#174ea6',
        pointBorderColor: '#ffffff',
      },
    ],
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
        <h2 className="font-bold mb-2 text-slate-800">Performance Comparison</h2>
        <Bar data={chartData} />
      </div>

      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
        <h2 className="font-bold mb-2 text-slate-800">Enrollment Trend</h2>
        <Line data={chartData} />
      </div>
    </div>
  );
};

export default Charts;
