import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { getCurrentUser } from './lib/api';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import AcceptInvitation from './pages/auth/AcceptInvitation';
import UserDashboard from './pages/customer/Dashboard';
import TableReservation from './pages/customer/TableReservation';
import Menu from './pages/customer/Menu';
import GameLibrary from './pages/customer/GameLibrary';
import MyReservations from './pages/customer/MyReservations';
import Tournaments from './pages/customer/Tournaments';
import LoyaltyDashboard from './pages/customer/LoyaltyDashboard';
import CustomerProfile from './pages/customer/Profile';
import CustomerNotifications from './pages/customer/Notifications';
import Layout from './components/customer/Layout';

// Employee Components & Pages
import EmployeeLayout from './components/employee/EmployeeLayout';
import EmployeeDashboard from './pages/employee/Dashboard';
import EmployeeNotifications from './pages/employee/Notifications';
import EmployeeProfile from './pages/employee/Profile';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminTableManagement from './pages/admin/TableManagement';
import AdminCheckinCheckout from './pages/admin/CheckinCheckout';
import AdminGameManagement from './pages/admin/GameManagement';
import AdminTournamentManagement from './pages/admin/TournamentManagement';
import AdminCustomerManagement from './pages/admin/CustomerManagement';
import AdminIncidents from './pages/admin/Incidents';
import AdminBilling from './pages/admin/Billing';
import EmployeeManagement from './pages/admin/EmployeeManagement';

function RequireRole({ allowedRoles, children }) {
  const user = getCurrentUser();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    const fallbackByRole = {
      admin: '/admin/dashboard',
      employee: '/employee/dashboard',
      customer: '/user/dashboard',
      staff: '/user/dashboard',
    };
    return <Navigate to={fallbackByRole[user.role] || '/login'} replace />;
  }

  return children;
}

function App() {
  return (
    <Router>
      <Routes>
        {/* Default page goes to Login */}
        <Route path="/" element={<Navigate to="/login" />} />
        
        {/* Auth Routes - No Layout */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/accept-invitation" element={<AcceptInvitation />} />
        
        {/* Protected Routes - With Layout */}
        <Route 
          path="/user/dashboard" 
          element={
            <RequireRole allowedRoles={['customer', 'staff']}>
              <Layout>
                <UserDashboard />
              </Layout>
            </RequireRole>
          } 
        />
        
        {/* Placeholder routes for other menu items */}
        <Route 
          path="/user/reservations" 
          element={
            <RequireRole allowedRoles={['customer', 'staff']}>
              <Layout>
                <TableReservation />
              </Layout>
            </RequireRole>
          } 
        />
        <Route 
          path="/user/menu" 
          element={
            <RequireRole allowedRoles={['customer', 'staff']}>
              <Layout>
                <Menu />
              </Layout>
            </RequireRole>
          } 
        />
        <Route 
          path="/user/library" 
          element={
            <RequireRole allowedRoles={['customer', 'staff']}>
              <Layout>
                <GameLibrary />
              </Layout>
            </RequireRole>
          } 
        />
        <Route 
          path="/user/my-reservations" 
          element={
            <RequireRole allowedRoles={['customer', 'staff']}>
              <Layout>
                <MyReservations />
              </Layout>
            </RequireRole>
          } 
        />
        <Route 
          path="/user/profile" 
          element={
            <RequireRole allowedRoles={['customer', 'staff']}>
              <Layout>
                <CustomerProfile />
              </Layout>
            </RequireRole>
          } 
        />
        <Route 
          path="/user/notifications" 
          element={
            <RequireRole allowedRoles={['customer', 'staff']}>
              <Layout>
                <CustomerNotifications />
              </Layout>
            </RequireRole>
          } 
        />
        <Route 
          path="/user/tournaments" 
          element={
            <RequireRole allowedRoles={['customer', 'staff']}>
              <Layout>
                <Tournaments />
              </Layout>
            </RequireRole>

          } 
        />
        <Route 
          path="/user/loyalty" 
          element={
            <RequireRole allowedRoles={['customer', 'staff']}>
              <Layout>
                <LoyaltyDashboard />
              </Layout>
            </RequireRole>
          } 
        />

        {/* Admin Routes */}
        <Route 
          path="/admin/dashboard" 
          element={
            <RequireRole allowedRoles={['admin']}>
              <AdminDashboard />
            </RequireRole>
          } 
        />
        <Route 
          path="/admin/reservations" 
          element={
            <RequireRole allowedRoles={['admin']}>
              <AdminTableManagement />
            </RequireRole>
          } 
        />
        <Route 
          path="/admin/checkin-checkout" 
          element={
            <RequireRole allowedRoles={['admin']}>
              <AdminCheckinCheckout />
            </RequireRole>
          } 
        />
        <Route 
          path="/admin/games" 
          element={
            <RequireRole allowedRoles={['admin']}>
              <AdminGameManagement />
            </RequireRole>
          } 
        />
        <Route 
          path="/admin/tournaments" 
          element={
            <RequireRole allowedRoles={['admin']}>
              <AdminTournamentManagement />
            </RequireRole>
          } 
        />
        <Route 
          path="/admin/customers" 
          element={
            <RequireRole allowedRoles={['admin']}>
              <AdminCustomerManagement />
            </RequireRole>
          } 
        />
        <Route 
          path="/admin/incidents" 
          element={
            <RequireRole allowedRoles={['admin']}>
              <AdminIncidents />
            </RequireRole>
          } 
        />
        <Route 
          path="/admin/billing" 
          element={
            <RequireRole allowedRoles={['admin']}>
              <AdminBilling />
            </RequireRole>
          } 
        />
        <Route 
          path="/admin/employees" 
          element={
            <RequireRole allowedRoles={['admin']}>
              <EmployeeManagement />
            </RequireRole>
          } 
        />

        {/* Employee Routes */}
        <Route 
          path="/employee/dashboard" 
          element={
            <RequireRole allowedRoles={['employee']}>
              <EmployeeLayout>
                <EmployeeDashboard />
              </EmployeeLayout>
            </RequireRole>
          } 
        />
        <Route 
          path="/employee/notifications" 
          element={
            <RequireRole allowedRoles={['employee']}>
              <EmployeeLayout>
                <EmployeeNotifications />
              </EmployeeLayout>
            </RequireRole>
          } 
        />
        <Route
          path="/employee/profile"
          element={
            <RequireRole allowedRoles={['employee']}>
              <EmployeeLayout>
                <EmployeeProfile />
              </EmployeeLayout>
            </RequireRole>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
