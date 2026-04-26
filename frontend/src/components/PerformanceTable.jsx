import React, { useEffect, useState } from 'react';
import api from '../api';

const PerformanceTable = () => {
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

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full overflow-hidden rounded-2xl bg-white">
        <thead>
          <tr className="bg-[#0f4b94] text-white">
            <th className="py-2 px-4 border">CDC Name</th>
            <th className="py-2 px-4 border">Overall Score</th>
            <th className="py-2 px-4 border">Rating</th>
            <th className="py-2 px-4 border">Reward</th>
          </tr>
        </thead>
        <tbody>
          {data.map((cdc) => (
            <tr key={cdc.id || cdc.cdc} className="text-center odd:bg-slate-50">
              <td className="py-2 px-4 border">{cdc.cdc_name || cdc.cdc}</td>
              <td className="py-2 px-4 border">{cdc.overall_score ? `${Number(cdc.overall_score).toFixed(1)}%` : 'N/A'}</td>
              <td className="py-2 px-4 border">{cdc.rating}</td>
              <td className="py-2 px-4 border">{cdc.reward || 'None'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PerformanceTable;
