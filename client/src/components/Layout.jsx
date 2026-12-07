import { Outlet } from 'react-router';
import EmergencyBar from './EmergencyBar';
import Navbar from './Navbar';
import Footer from './Footer';

// Shared frame for every page
export default function Layout() {
  return (
    <div className="flex min-h-svh flex-col">
      <EmergencyBar />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
