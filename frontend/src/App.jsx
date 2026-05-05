import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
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
import AdminCustomerManagement from './pages/admin/CustomerManagement';
import AdminIncidents from './pages/admin/Incidents';
import AdminBilling from './pages/admin/Billing';
import EmployeeManagement from './pages/admin/EmployeeManagement';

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
            <Layout>
              <UserDashboard />
            </Layout>
          } 
        />
        
        {/* Placeholder routes for other menu items */}
        <Route 
          path="/user/reservations" 
          element={
            <Layout>
              <TableReservation />
            </Layout>
          } 
        />
        <Route 
          path="/user/menu" 
          element={
            <Layout>
              <Menu />
            </Layout>
          } 
        />
        <Route 
          path="/user/library" 
          element={
            <Layout>
              <GameLibrary />
            </Layout>
          } 
        />
        <Route 
          path="/user/my-reservations" 
          element={
            <Layout>
              <MyReservations />
            </Layout>
          } 
        />
        <Route 
          path="/user/profile" 
          element={
            <Layout>
              <CustomerProfile />
            </Layout>
          } 
        />
        <Route 
          path="/user/notifications" 
          element={
            <Layout>
              <CustomerNotifications />
            </Layout>
          } 
        />
        <Route 
          path="/user/tournaments" 
          element={
            <Layout>
              <Tournaments />
            </Layout>

          } 
        />
        <Route 
          path="/user/loyalty" 
          element={
            <Layout>
              <LoyaltyDashboard />
            </Layout>
          } 
        />

        {/* Admin Routes */}
        <Route 
          path="/admin/dashboard" 
          element={<AdminDashboard />} 
        />
        <Route 
          path="/admin/reservations" 
          element={<AdminTableManagement />} 
        />
        <Route 
          path="/admin/checkin-checkout" 
          element={<AdminCheckinCheckout />} 
        />
        <Route 
          path="/admin/games" 
          element={<AdminGameManagement />} 
        />
        <Route 
          path="/admin/customers" 
          element={<AdminCustomerManagement />} 
        />
        <Route 
          path="/admin/incidents" 
          element={<AdminIncidents />} 
        />
        <Route 
          path="/admin/billing" 
          element={<AdminBilling />} 
        />
        <Route 
          path="/admin/employees" 
          element={<EmployeeManagement />} 
        />

        {/* Employee Routes */}
        <Route 
          path="/employee/dashboard" 
          element={
            <EmployeeLayout>
              <EmployeeDashboard />
            </EmployeeLayout>
          } 
        />
        <Route 
          path="/employee/notifications" 
          element={
            <EmployeeLayout>
              <EmployeeNotifications />
            </EmployeeLayout>
          } 
        />
        <Route
          path="/employee/profile"
          element={
            <EmployeeLayout>
              <EmployeeProfile />
            </EmployeeLayout>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
