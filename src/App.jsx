import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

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

function App() {
  return (
    <Router basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route path="/scan" element={<ScanPass />} />
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/my-bookings" element={<MyBookings />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/map" element={<CourtMap />} />
        <Route path="/court/:id" element={<CourtDetails />} />
        <Route path="/owner" element={<OwnerDashboard />} />
        <Route path="/support" element={<CustomerSupport />} />
        <Route path="/about" element={<About />} />
        <Route path="/owner-dashboard" element={<OwnerDashboard />} />
        <Route path="/lobby" element={<SquadLobby />} />
        <Route path="/squad-lobby" element={<SquadLobby />} />
        <Route path="/lobby/:id" element={<LobbyDetails />} />
      </Routes>
    </Router>
  );
}

export default App;