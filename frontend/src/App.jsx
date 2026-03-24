import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import UserDashboard from './pages/user/Dashboard';
import Layout from './components/user/Layout';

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
              <div className="text-white">Table Reservations Page</div>
            </Layout>
          } 
        />
        <Route 
          path="/user/menu" 
          element={
            <Layout>
              <div className="text-white">Menu Page</div>
            </Layout>
          } 
        />
        <Route 
          path="/user/library" 
          element={
            <Layout>
              <div className="text-white">Game Library Page</div>
            </Layout>
          } 
        />
        <Route 
          path="/user/tournaments" 
          element={
            <Layout>
              <div className="text-white">Tournaments Page</div>
            </Layout>
          } 
        />
        <Route 
          path="/user/loyalty" 
          element={
            <Layout>
              <div className="text-white">Loyalty Dashboard Page</div>
            </Layout>
          } 
        />
      </Routes>
    </Router>
  );
}

export default App;