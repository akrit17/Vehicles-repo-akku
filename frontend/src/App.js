import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Auth pages
import Login from './pages/Login';
import Register from './pages/Register';

// Admin pages
import AdminDashboard from './pages/admin/Dashboard';
import PartsManagement from './pages/admin/PartsManagement';
import VendorManagement from './pages/admin/VendorManagement';
import StaffManagement from './pages/admin/StaffManagement';
import PurchaseInvoices from './pages/admin/PurchaseInvoices';
import Reports from './pages/admin/Reports';

// Staff pages
import StaffDashboard from './pages/staff/Dashboard';
import CustomerRegistration from './pages/staff/CustomerRegistration';
import CustomerSearch from './pages/staff/CustomerSearch';
import SalesPoint from './pages/staff/SalesPoint';
import CustomerReports from './pages/staff/CustomerReports';
import AppointmentsManagement from './pages/staff/Appointments';
import PartRequestsManagement from './pages/staff/PartRequestsManagement';

// Customer pages
import CustomerDashboard from './pages/customer/Dashboard';
import Profile from './pages/customer/Profile';
import Appointments from './pages/customer/Appointments';
import PurchaseHistory from './pages/customer/PurchaseHistory';
import PartRequests from './pages/customer/PartRequests';
import ReviewsPage from './pages/customer/Reviews';

// Shared
import PrivateRoute from './components/PrivateRoute';

function App() {
  const { user } = useAuth();

  const defaultRedirect = () => {
    if (!user) return '/login';
    if (user.role === 'Admin') return '/admin';
    if (user.role === 'Staff') return '/staff';
    return '/customer';
  };

  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/login" element={user ? <Navigate to={defaultRedirect()} /> : <Login />} />
        <Route path="/register" element={user ? <Navigate to={defaultRedirect()} /> : <Register />} />

        {/* Admin routes */}
        <Route path="/admin" element={<PrivateRoute roles={['Admin']}><AdminDashboard /></PrivateRoute>} />
        <Route path="/admin/parts" element={<PrivateRoute roles={['Admin']}><PartsManagement /></PrivateRoute>} />
        <Route path="/admin/vendors" element={<PrivateRoute roles={['Admin']}><VendorManagement /></PrivateRoute>} />
        <Route path="/admin/staff" element={<PrivateRoute roles={['Admin']}><StaffManagement /></PrivateRoute>} />
        <Route path="/admin/purchases" element={<PrivateRoute roles={['Admin']}><PurchaseInvoices /></PrivateRoute>} />
        <Route path="/admin/appointments" element={<PrivateRoute roles={['Admin']}><AppointmentsManagement /></PrivateRoute>} />
        <Route path="/admin/part-requests" element={<PrivateRoute roles={['Admin']}><PartRequestsManagement /></PrivateRoute>} />
        <Route path="/admin/reports" element={<PrivateRoute roles={['Admin']}><Reports /></PrivateRoute>} />

        {/* Staff routes */}
        <Route path="/staff" element={<PrivateRoute roles={['Staff', 'Admin']}><StaffDashboard /></PrivateRoute>} />
        <Route path="/staff/customers/register" element={<PrivateRoute roles={['Staff', 'Admin']}><CustomerRegistration /></PrivateRoute>} />
        <Route path="/staff/customers/search" element={<PrivateRoute roles={['Staff', 'Admin']}><CustomerSearch /></PrivateRoute>} />
        <Route path="/staff/sales" element={<PrivateRoute roles={['Staff', 'Admin']}><SalesPoint /></PrivateRoute>} />
        <Route path="/staff/reports" element={<PrivateRoute roles={['Staff', 'Admin']}><CustomerReports /></PrivateRoute>} />
        <Route path="/staff/appointments" element={<PrivateRoute roles={['Staff', 'Admin']}><AppointmentsManagement /></PrivateRoute>} />
        <Route path="/staff/part-requests" element={<PrivateRoute roles={['Staff', 'Admin']}><PartRequestsManagement /></PrivateRoute>} />

        {/* Customer routes */}
        <Route path="/customer" element={<PrivateRoute roles={['Customer']}><CustomerDashboard /></PrivateRoute>} />
        <Route path="/customer/profile" element={<PrivateRoute roles={['Customer']}><Profile /></PrivateRoute>} />
        <Route path="/customer/appointments" element={<PrivateRoute roles={['Customer']}><Appointments /></PrivateRoute>} />
        <Route path="/customer/history" element={<PrivateRoute roles={['Customer']}><PurchaseHistory /></PrivateRoute>} />
        <Route path="/customer/part-requests" element={<PrivateRoute roles={['Customer']}><PartRequests /></PrivateRoute>} />
        <Route path="/customer/reviews" element={<PrivateRoute roles={['Customer']}><ReviewsPage /></PrivateRoute>} />

        {/* Default redirect */}
        <Route path="*" element={<Navigate to={defaultRedirect()} />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
