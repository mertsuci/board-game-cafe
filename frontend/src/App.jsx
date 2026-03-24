import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import UserDashboard from './pages/user/Dashboard';
import TableReservation from './pages/user/TableReservation';
import Menu from './pages/user/Menu';
import GameLibrary from './pages/user/GameLibrary';
import MyReservations from './pages/user/MyReservations';
import Tournaments from './pages/user/Tournaments';
import LoyaltyDashboard from './pages/user/LoyaltyDashboard';
import Layout from './components/user/Layout';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminTableManagement from './pages/admin/TableManagement';
import AdminCheckinCheckout from './pages/admin/CheckinCheckout';
import AdminGameManagement from './pages/admin/GameManagement';
import AdminCustomerManagement from './pages/admin/CustomerManagement';
import AdminIncidents from './pages/admin/Incidents';
import AdminBilling from './pages/admin/Billing';

function App() {
  return (
    <Router>
      <Routes>
        {/* Default page goes to Login */}
        <Route path="/" element={<Navigate to="/login" />} />
        
        {/* Auth Routes - No Layout */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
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
      </Routes>
    </Router>
  );
}

export default App;