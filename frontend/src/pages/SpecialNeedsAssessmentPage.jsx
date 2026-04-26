import React, { useState } from 'react';
import RoleLayout from '../components/RoleLayout';

function SpecialNeedsAssessmentPage() {
  const activeRole = localStorage.getItem('role') || 'staff';
  const [assessmentData, setAssessmentData] = useState({
    assessmentType: 'first', // first, second, third
    sessionNumber: 1,
    totalChildren: '',
    specialNeedsChildren: '',
    regularChildren: '',
    date: '',
    checklist: {},
    score: 0,
    notes: '',
  });

  const checklistItems = [
    'Follows simple instructions',
    'Recognizes colors',
    'Counts to 10',
    'Shares toys with others',
    'Expresses emotions appropriately',
    'Recognizes shapes',
    'Sings simple songs',
    'Plays cooperatively',
    'Identifies body parts',
    'Follows routines',
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setAssessmentData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleChecklistChange = (item, value) => {
    setAssessmentData((prev) => ({
      ...prev,
      checklist: {
        ...prev.checklist,
        [item]: value,
      },
    }));
  };

  const calculateScore = () => {
    const checks = Object.values(assessmentData.checklist).filter(v => v === 'check').length;
    const total = Object.keys(assessmentData.checklist).length;
    return total > 0 ? Math.round((checks / total) * 100) : 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const score = calculateScore();
    setAssessmentData((prev) => ({ ...prev, score }));
    console.log('Special Needs Assessment submitted', { ...assessmentData, score });
    alert(`Special Needs Assessment submitted. Score: ${score}%`);
  };

  return (
    <RoleLayout role={activeRole}>
      <div className="max-w-6xl mx-auto bg-white rounded-lg shadow-lg p-8">
        <div className="border-b-4 border-blue-600 pb-4 mb-6">
          <h1 className="text-3xl font-bold text-center text-gray-800">D. PROGRAMS AND SERVICES</h1>
          <h2 className="text-2xl font-semibold text-center text-gray-700">Special Needs Assessment and Testing</h2>
          <p className="text-center text-gray-600 text-sm mt-2">Digitized checklist and scoring system</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Assessment Details */}
          <section className="border border-gray-200 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Assessment Details</h3>
            <div className="grid gap-6 md:grid-cols-3">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Assessment Type</label>
                <select
                  name="assessmentType"
                  value={assessmentData.assessmentType}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="first">First Assessment</option>
                  <option value="second">Second Assessment</option>
                  <option value="third">Third Assessment</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Session Number</label>
                <input
                  type="number"
                  name="sessionNumber"
                  value={assessmentData.sessionNumber}
                  onChange={handleInputChange}
                  min="1"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Date</label>
                <input
                  type="date"
                  name="date"
                  value={assessmentData.date}
                  onChange={handleInputChange}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
            <div className="grid gap-6 md:grid-cols-3 mt-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Total Children (25-30 per session)</label>
                <input
                  type="number"
                  name="totalChildren"
                  value={assessmentData.totalChildren}
                  onChange={handleInputChange}
                  min="1"
                  max="30"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Special Needs Children</label>
                <input
                  type="number"
                  name="specialNeedsChildren"
                  value={assessmentData.specialNeedsChildren}
                  onChange={handleInputChange}
                  min="0"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Regular Children</label>
                <input
                  type="number"
                  name="regularChildren"
                  value={assessmentData.regularChildren}
                  onChange={handleInputChange}
                  min="0"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
            <p className="text-sm text-gray-600 mt-2">Children with special needs are integrated with regular children. If there are many children, conduct multiple sessions.</p>
          </section>

          {/* Checklist */}
          <section className="border border-gray-200 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Assessment Checklist</h3>
            <p className="text-gray-600 mb-4">Volunteers or CDWs give tasks to the children. Mark with ✔ if able to perform, X if unable.</p>
            <div className="space-y-3">
              {checklistItems.map((item) => (
                <div key={item} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-700">{item}</span>
                  <div className="flex gap-4">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name={item}
                        value="check"
                        checked={assessmentData.checklist[item] === 'check'}
                        onChange={() => handleChecklistChange(item, 'check')}
                        className="mr-1"
                      />
                      ✔ Able
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name={item}
                        value="x"
                        checked={assessmentData.checklist[item] === 'x'}
                        onChange={() => handleChecklistChange(item, 'x')}
                        className="mr-1"
                      />
                      ✗ Unable
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Score and Notes */}
          <section className="border border-gray-200 rounded-lg p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Scoring and Notes</h3>
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Calculated Score (%)</label>
                <input
                  type="number"
                  value={calculateScore()}
                  readOnly
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Notes</label>
                <textarea
                  name="notes"
                  value={assessmentData.notes}
                  onChange={handleInputChange}
                  rows="3"
                  placeholder="Additional observations or notes"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
          </section>

          <div className="flex flex-col gap-4 sm:flex-row justify-center">
            <button
              type="submit"
              className="w-full sm:w-auto px-8 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition"
            >
              Submit Assessment
            </button>
          </div>
        </form>
      </div>
    </RoleLayout>
  );
}

export default SpecialNeedsAssessmentPage;
