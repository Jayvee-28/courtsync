import { BrowserRouter as Router, Navigate, Routes, Route } from 'react-router-dom';

// Import all your pages
import Home from './pages/Home';
import Register from './pages/Register';
import Login from './pages/Login';
import MyBookings from './pages/MyBookings';
import AdminDashboard from './pages/AdminDashboard';
import Profile from './pages/Profile';
import CourtMap from './pages/CourtMap';
import ScanPass from './pages/ScanPass';
import CourtDetails from './pages/CourtDetails';
import OwnerDashboard from './pages/OwnerDashboard';
import CustomerSupport from './pages/CustomerSupport';
import About from './pages/About';
import SquadLobby from './pages/SquadLobby';
import LobbyDetails from './pages/LobbyDetails';

function FacilityRedirect({ children }) {
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('courtsync_user') || 'null');
    } catch {
      return null;
    }
  })();

  const dashboardPath = user?.role === 'admin'
    ? '/admin'
    : user?.role === 'owner'
      ? '/owner-dashboard'
      : null;

  return dashboardPath ? <Navigate to={dashboardPath} replace /> : children;
}

function App() {
  return (
    <Router basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route path="/scan" element={<ScanPass />} />
        <Route path="/" element={<FacilityRedirect><Home /></FacilityRedirect>} />
        <Route path="/find-courts" element={<FacilityRedirect><Home /></FacilityRedirect>} />
        <Route path="/register" element={<FacilityRedirect><Register /></FacilityRedirect>} />
        <Route path="/login" element={<FacilityRedirect><Login /></FacilityRedirect>} />
        <Route path="/my-bookings" element={<FacilityRedirect><MyBookings /></FacilityRedirect>} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/profile" element={<FacilityRedirect><Profile /></FacilityRedirect>} />
        <Route path="/map" element={<FacilityRedirect><CourtMap /></FacilityRedirect>} />
        <Route path="/court/:id" element={<FacilityRedirect><CourtDetails /></FacilityRedirect>} />
        <Route path="/owner" element={<OwnerDashboard />} />
        <Route path="/support" element={<FacilityRedirect><CustomerSupport /></FacilityRedirect>} />
        <Route path="/about" element={<FacilityRedirect><About /></FacilityRedirect>} />
        <Route path="/owner-dashboard" element={<OwnerDashboard />} />
        <Route path="/lobby" element={<FacilityRedirect><SquadLobby /></FacilityRedirect>} />
        <Route path="/squad-lobby" element={<FacilityRedirect><SquadLobby /></FacilityRedirect>} />
        <Route path="/lobby/:id" element={<FacilityRedirect><LobbyDetails /></FacilityRedirect>} />
      </Routes>
    </Router>
  );
}

export default App;