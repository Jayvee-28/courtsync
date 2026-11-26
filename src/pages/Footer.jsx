import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 py-12 text-sm">
      <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
        
        {/* Brand */}
        <div className="space-y-4">
          <h3 className="text-xl font-bold text-white tracking-tight">CourtSync</h3>
          <p className="text-gray-400">Precision sports management at your fingertips. Book instantly, play immediately.</p>
        </div>

        {/* Quick Links */}
        <div className="space-y-4">
          <h4 className="text-white font-semibold uppercase tracking-wider">Platform</h4>
          <ul className="space-y-2">
            <li><Link to="/find-courts" className="hover:text-white transition-colors">Find Courts</Link></li>
            <li><Link to="/my-bookings" className="hover:text-white transition-colors">My Bookings</Link></li>
          </ul>
        </div>

        {/* Company */}
        <div className="space-y-4">
          <h4 className="text-white font-semibold uppercase tracking-wider">Company</h4>
          <ul className="space-y-2">
            <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
            <li><Link to="/support" className="hover:text-white transition-colors">Help & Support</Link></li>
          </ul>
        </div>

        {/* Legal */}
        <div className="space-y-4">
          <h4 className="text-white font-semibold uppercase tracking-wider">Legal</h4>
          <ul className="space-y-2">
            <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
          </ul>
        </div>
        
      </div>
      <div className="max-w-6xl mx-auto px-6 mt-12 pt-8 border-t border-gray-800 text-center text-gray-500">
        &copy; {new Date().getFullYear()} CourtSync. Developed by John Paul L. Manayon.
      </div>
    </footer>
  );
}