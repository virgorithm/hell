import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import LogoutButton from '../components/LogoutButton';
import api from '../api';
import NotificationHighlights from '../components/NotificationHighlights';

function CityPlanningDashboard() {
  const [receivedFiles, setReceivedFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchReceivedFiles();
  }, []);

  const fetchReceivedFiles = async () => {
    try {
      setLoading(true);
      const response = await api.get('/population-data/');
      setReceivedFiles(response.data);
    } catch (err) {
      console.error('Failed to fetch files:', err);
      setError('Failed to load population data files');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkReceived = async (fileId) => {
    try {
      await api.post(`/population-data/${fileId}/mark_received/`);
      fetchReceivedFiles(); // Refresh the list
    } catch (err) {
      console.error('Failed to mark as received:', err);
      alert('Failed to mark file as received');
    }
  };

  const handleSendToCSWDO = async (fileId) => {
    try {
      // Update local state to show sending
      setReceivedFiles(files =>
        files.map(file =>
          file.id === fileId ? { ...file, status: 'sending' } : file
        )
      );

      await api.post(`/population-data/${fileId}/send_to_cswdo/`);

      // Refresh the list to get updated status
      await fetchReceivedFiles();

      alert('✅ Data successfully sent to CSWDO!\n\n📊 Next: CSWDO will validate, analyze, and use this data for:\n• Performance monitoring\n• Policy planning\n• Resource allocation\n• Analytics dashboards\n\n👀 CSWDO admins can view this data in: Admin → Population Data section');
    } catch (err) {
      console.error('Failed to send to CSWDO:', err);
      alert('Failed to send data to CSWDO');
      // Revert the sending status
      setReceivedFiles(files =>
        files.map(file =>
          file.id === fileId ? { ...file, status: 'received' } : file
        )
      );
    }
  };

  const handleDownload = async (file) => {
    try {
      const response = await api.get(`/population-data/${file.id}/`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', file.data_file.split('/').pop());
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Failed to download file:', err);
      alert('Failed to download file');
    }
  };

  const pendingFiles = receivedFiles.filter(f => f.status === 'submitted' || f.status === 'received');
  const sentFiles = receivedFiles.filter(f => f.status === 'sent_to_cswdo' || f.status === 'received_by_cswdo');
  const sendingFiles = receivedFiles.filter(f => f.status === 'sending');

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading population data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
            <svg className="w-12 h-12 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-lg font-semibold text-red-800 mb-2">Error Loading Data</h3>
            <p className="text-red-600">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2">🏛️ City Planning Office</h1>
            <p className="text-lg text-gray-600">Population Data Coordination Hub</p>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/planning/profile" className="hidden rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white sm:inline-flex">
              My Profile
            </Link>
            <LogoutButton />
          </div>
        </div>

        <div className="mb-8">
          <NotificationHighlights title="Planning Attention Now" compact />
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* File Management Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
              <div className="flex items-center mb-6">
                <div className="bg-green-500 p-3 rounded-full mr-4">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">Data Files from CHO</h2>
                  <p className="text-gray-600">Review and forward children's population data to CSWDO</p>
                </div>
              </div>

              {/* Pending Files */}
              <div className="mb-8">
                <h3 className="text-xl font-semibold text-yellow-600 mb-4">Pending - Send to CSWDO</h3>
                <div className="space-y-4">
                  {pendingFiles.map(file => (
                    <div key={file.id} className="border border-yellow-200 rounded-lg p-4 bg-yellow-50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="bg-yellow-500 p-2 rounded-full mr-4">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-800">{file.title}</h4>
                            <p className="text-sm text-gray-600">
                              Submitted by: {file.submitted_by_name} ({file.submitted_by_role}) | {new Date(file.submitted_on).toLocaleDateString()} | Records: {file.total_records}
                            </p>
                            {file.description && (
                              <p className="text-sm text-gray-500 mt-1">{file.description}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {file.data_file && (
                            <button
                              onClick={() => handleDownload(file)}
                              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                            >
                              Download
                            </button>
                          )}
                          {file.status === 'submitted' && (
                            <button
                              onClick={() => handleMarkReceived(file.id)}
                              className="px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors"
                            >
                              Mark Received
                            </button>
                          )}
                          {file.status === 'received' && (
                            <button
                              onClick={() => handleSendToCSWDO(file.id)}
                              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center"
                            >
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                              </svg>
                              Send to CSWDO
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  {pendingFiles.length === 0 && (
                    <p className="text-center text-gray-500 py-8">No pending files from CHO</p>
                  )}
                </div>
              </div>

              {/* Sending Files */}
              {sendingFiles.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-xl font-semibold text-blue-600 mb-4">Sending to CSWDO...</h3>
                  <div className="space-y-4">
                    {sendingFiles.map(file => (
                      <div key={file.id} className="border border-blue-200 rounded-lg p-4 bg-blue-50">
                        <div className="flex items-center">
                          <div className="bg-blue-500 p-2 rounded-full mr-4">
                            <svg className="animate-spin w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-800">{file.name}</h4>
                            <p className="text-sm text-gray-600">Sending to CSWDO...</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sent Files History */}
              <div>
                <h3 className="text-xl font-semibold text-green-600 mb-4">Sent Files History</h3>
                <div className="space-y-4">
                  {sentFiles.map(file => (
                    <div key={file.id} className="border border-green-200 rounded-lg p-4 bg-green-50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="bg-green-500 p-2 rounded-full mr-4">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-800">{file.title}</h4>
                            <p className="text-sm text-gray-600">
                              Submitted by: {file.submitted_by_name} | Sent: {file.sent_to_cswdo_on ? new Date(file.sent_to_cswdo_on).toLocaleDateString() : 'N/A'} | Records: {file.total_records} | Status: {file.status === 'sent_to_cswdo' ? 'Sent to CSWDO' : 'Received by CSWDO'}
                            </p>
                            {file.description && (
                              <p className="text-sm text-gray-500 mt-1">{file.description}</p>
                            )}
                          </div>
                        </div>
                        {file.data_file && (
                          <button
                            onClick={() => handleDownload(file)}
                            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                          >
                            Download
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {sentFiles.length === 0 && (
                    <p className="text-center text-gray-500 py-8">No files sent yet</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Stats Sidebar */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                Statistics
              </h3>
              <div className="space-y-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">{receivedFiles.length}</div>
                  <div className="text-sm text-gray-600">Total Files Received</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-yellow-600">{pendingFiles.length}</div>
                  <div className="text-sm text-gray-600">Pending to Send</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">{sentFiles.length}</div>
                  <div className="text-sm text-gray-600">Sent to CSWDO</div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Recent Activity
              </h3>
              <div className="space-y-3">
                {receivedFiles.slice(0, 3).map(file => (
                  <div key={file.id} className="flex items-center text-sm">
                    <div className={`w-2 h-2 rounded-full mr-3 ${file.status === 'sent' ? 'bg-green-500' : file.status === 'sending' ? 'bg-blue-500' : 'bg-yellow-500'}`}></div>
                    <span className="text-gray-600">
                      {file.status === 'sent' ? 'Sent to CSWDO' : file.status === 'sending' ? 'Sending...' : 'Received from CHO'}: {file.name}
                    </span>
                  </div>
                ))}
                {receivedFiles.length === 0 && (
                  <div className="flex items-center text-sm">
                    <div className="w-2 h-2 bg-gray-400 rounded-full mr-3"></div>
                    <span className="text-gray-600">No recent activity</span>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
                What Happens Next?
              </h3>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-green-600 font-bold text-sm">1</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-gray-800">Data Validation</h4>
                    <p className="text-xs text-gray-600">CSWDO validates and processes the population data for accuracy and completeness.</p>
                    <p className="text-xs text-blue-600">📍 View in: Admin → Population Data</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 font-bold text-sm">2</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-gray-800">Analytics & Reports</h4>
                    <p className="text-xs text-gray-600">Data feeds into analytics dashboards for performance monitoring and trend analysis.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                    <span className="text-purple-600 font-bold text-sm">3</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-gray-800">Policy & Planning</h4>
                    <p className="text-xs text-gray-600">Information supports policy decisions, resource allocation, and future planning initiatives.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                    <span className="text-orange-600 font-bold text-sm">4</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-gray-800">Feedback Loop</h4>
                    <p className="text-xs text-gray-600">Processed insights are shared back with CHO and Planning offices for continuous improvement.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CityPlanningDashboard;
                  
