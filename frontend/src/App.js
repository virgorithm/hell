import React from 'react';
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import DaycareCentersPage from './pages/DaycareCentersPage';
import CDCDetailPage from './pages/CDCDetailPage';
import ReportsPage from './pages/ReportsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import NationalBenchmarkPage from './pages/NationalBenchmarkPage';
import AccreditationPage from './pages/AccreditationPage';
import CDCRegistrationForm from './pages/CDCRegistrationForm';
import SNPPage from './pages/SNPPage';
import CDWDashboard from './pages/CDWDashboard';
import CDWReportForm from './pages/CDWReportForm';
import CDCProfileForm from './pages/CDCProfileForm';
import CDWReportsCenter from './pages/CDWReportsCenter';
import QuarterlyReportFormPage from './pages/QuarterlyReportFormPage';
import RegularProgramsPage from './pages/RegularProgramsPage';
import SpecialNeedsAssessmentPage from './pages/SpecialNeedsAssessmentPage';
import CDCCurriculumPage from './pages/CDCCurriculumPage';
import AdminProgramsPage from './pages/AdminProgramsPage';
import PlaceholderPage from './pages/PlaceholderPage';
import RoleDashboard from './pages/RoleDashboard';
import AdminLayout from './components/AdminLayout';
import RoleLayout from './components/RoleLayout';
import MyProfile from './pages/MyProfile';
import NotificationsPage from './pages/NotificationsPage';
import CHODashboard from './pages/CHODashboard';
import CityPlanningDashboard from './pages/CityPlanningDashboard';
import PopulationDataPage from './pages/PopulationDataPage';
import CoverageMapPage from './pages/CoverageMapPage';
import PopulationMapPage from './pages/PopulationMapPage';
import AboutPage from './pages/AboutPage';

function App() {
  const token = localStorage.getItem('access');
  const role = localStorage.getItem('role');
  const withRoleLayout = (roleName, element) => <RoleLayout role={roleName}>{element}</RoleLayout>;

  return (
    <BrowserRouter>
      <Routes>

        {/* LOGIN */}
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* ADMIN */}
        <Route
          path="/admin"
          element={token && role === 'admin' ? <AdminLayout /> : <Login />}
        >
          <Route index element={<Dashboard />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="daycare-centers" element={<DaycareCentersPage />} />
          <Route path="daycare-centers/:cdcId" element={<CDCDetailPage />} />
          <Route path="daycare-centers/:cdcId/edit" element={<CDCRegistrationForm />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="population-data" element={<PopulationDataPage />} />
          <Route path="coverage-map" element={<CoverageMapPage />} />
          <Route path="population-map" element={<PopulationMapPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="national-benchmark" element={<NationalBenchmarkPage />} />
          <Route path="accreditation" element={<AccreditationPage />} />
          <Route path="programs" element={<AdminProgramsPage />} />
          <Route path="regular-programs" element={<RegularProgramsPage />} />
          <Route path="curriculum-assessment" element={<CDCCurriculumPage />} />
          <Route path="special-needs" element={<SpecialNeedsAssessmentPage />} />
          <Route path="cdc-registration" element={<CDCRegistrationForm />} />
          <Route path="snp" element={<SNPPage />} />
          <Route path="profile" element={<MyProfile />} />
          <Route path="about" element={<AboutPage />} />
        </Route>
        <Route path="/admin/dashboard" element={<Navigate to="/admin" replace />} />

        {/* CDW */}
        <Route
          path="/cdw"
          element={token && role === 'cdw' ? <CDWDashboard /> : <Login />}
        />
        <Route
          path="/cdw/report"
          element={token && role === 'cdw' ? <CDWReportForm /> : <Login />}
        />
        <Route
          path="/cdw/reports"
          element={token && role === 'cdw' ? <CDWReportsCenter /> : <Login />}
        />
        <Route
          path="/cdw/quarterly-reports/:reportType"
          element={token && role === 'cdw' ? <QuarterlyReportFormPage /> : <Login />}
        />
        <Route
          path="/cdw/form7"
          element={token && role === 'cdw' ? <CDCProfileForm /> : <Login />}
        />
        <Route
          path="/cdw/accreditation"
          element={token && role === 'cdw' ? withRoleLayout('cdw', <AccreditationPage />) : <Login />}
        />
        <Route
          path="/cdw/regular-programs"
          element={token && role === 'cdw' ? <RegularProgramsPage /> : <Login />}
        />
        <Route
          path="/cdw/curriculum-assessment"
          element={token && role === 'cdw' ? withRoleLayout('cdw', <CDCCurriculumPage />) : <Login />}
        />
        <Route
          path="/cdw/special-needs"
          element={token && role === 'cdw' ? <SpecialNeedsAssessmentPage /> : <Login />}
        />
        <Route
          path="/cdw/profile"
          element={token && role === 'cdw' ? withRoleLayout('cdw', <MyProfile />) : <Login />}
        />
        <Route
          path="/cdw/notifications"
          element={token && role === 'cdw' ? withRoleLayout('cdw', <NotificationsPage />) : <Login />}
        />
        <Route
          path="/cdw/about"
          element={token && role === 'cdw' ? withRoleLayout('cdw', <AboutPage />) : <Login />}
        />

        {/* CHO */}
        <Route
          path="/cho"
          element={token && role === 'cho' ? withRoleLayout('cho', <CHODashboard />) : <Login />}
        />

        <Route
          path="/staff"
          element={token && role === 'staff' ? <RoleDashboard role="staff" /> : <Login />}
        />
        <Route
          path="/staff/operations"
          element={token && role === 'staff' ? withRoleLayout('staff', <AdminProgramsPage />) : <Login />}
        />
        <Route
          path="/staff/reports"
          element={token && role === 'staff' ? withRoleLayout('staff', <ReportsPage />) : <Login />}
        />
        <Route
          path="/staff/population-data"
          element={token && role === 'staff' ? withRoleLayout('staff', <PopulationDataPage />) : <Login />}
        />
        <Route
          path="/staff/regular-programs"
          element={token && role === 'staff' ? <RegularProgramsPage /> : <Login />}
        />
        <Route
          path="/staff/curriculum-assessment"
          element={token && role === 'staff' ? withRoleLayout('staff', <CDCCurriculumPage />) : <Login />}
        />
        <Route
          path="/staff/national-benchmark"
          element={token && role === 'staff' ? withRoleLayout('staff', <NationalBenchmarkPage />) : <Login />}
        />
        <Route
          path="/staff/special-needs"
          element={token && role === 'staff' ? <SpecialNeedsAssessmentPage /> : <Login />}
        />
        <Route
          path="/staff/profile"
          element={token && role === 'staff' ? withRoleLayout('staff', <MyProfile />) : <Login />}
        />
        <Route
          path="/staff/notifications"
          element={token && role === 'staff' ? withRoleLayout('staff', <NotificationsPage />) : <Login />}
        />
        <Route
          path="/staff/about"
          element={token && role === 'staff' ? withRoleLayout('staff', <AboutPage />) : <Login />}
        />

        <Route
          path="/cho/health-monitoring"
          element={token && role === 'cho' ? withRoleLayout('cho', <PlaceholderPage title="Health Monitoring" description="This section will support CDW health monitoring activities." />) : <Login />}
        />
        <Route
          path="/cho/nutrition"
          element={token && role === 'cho' ? withRoleLayout('cho', <PlaceholderPage title="Nutrition" description="This section will support nutrition coordination and tracking." />) : <Login />}
        />
        <Route
          path="/cho/reports"
          element={token && role === 'cho' ? withRoleLayout('cho', <PlaceholderPage title="Reports" description="This section will show CHO-related service reports." />) : <Login />}
        />
        <Route
          path="/cho/regular-programs"
          element={token && role === 'cho' ? <RegularProgramsPage /> : <Login />}
        />
        <Route
          path="/cho/special-needs"
          element={token && role === 'cho' ? <SpecialNeedsAssessmentPage /> : <Login />}
        />
        <Route
          path="/cho/profile"
          element={token && role === 'cho' ? withRoleLayout('cho', <MyProfile />) : <Login />}
        />
        <Route
          path="/cho/notifications"
          element={token && role === 'cho' ? withRoleLayout('cho', <NotificationsPage />) : <Login />}
        />
        <Route
          path="/cho/about"
          element={token && role === 'cho' ? withRoleLayout('cho', <AboutPage />) : <Login />}
        />

        <Route
          path="/planning"
          element={token && (role === 'planning' || role === 'city_planning') ? withRoleLayout('planning', <CityPlanningDashboard />) : <Login />}
        />
        <Route
          path="/planning/analytics"
          element={token && (role === 'planning' || role === 'city_planning') ? withRoleLayout('planning', <PlaceholderPage title="Analytics" description="This section will provide planning analytics and metrics." />) : <Login />}
        />
        <Route
          path="/planning/national-benchmark"
          element={token && (role === 'planning' || role === 'city_planning') ? withRoleLayout('planning', <NationalBenchmarkPage />) : <Login />}
        />
        <Route
          path="/planning/coverage"
          element={token && (role === 'planning' || role === 'city_planning') ? withRoleLayout('planning', <CoverageMapPage />) : <Login />}
        />
        <Route
          path="/planning/forecasts"
          element={token && (role === 'planning' || role === 'city_planning') ? withRoleLayout('planning', <PlaceholderPage title="Forecasts" description="This section will provide planning forecasts and projections." />) : <Login />}
        />
        <Route
          path="/planning/profile"
          element={token && (role === 'planning' || role === 'city_planning') ? withRoleLayout('planning', <MyProfile />) : <Login />}
        />
        <Route
          path="/planning/notifications"
          element={token && (role === 'planning' || role === 'city_planning') ? withRoleLayout('planning', <NotificationsPage />) : <Login />}
        />
        <Route
          path="/planning/about"
          element={token && (role === 'planning' || role === 'city_planning') ? withRoleLayout('planning', <AboutPage />) : <Login />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
