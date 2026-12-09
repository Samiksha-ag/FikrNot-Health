import { Suspense } from 'react';
import { Outlet } from 'react-router';
import EmergencyBar from './EmergencyBar';
import DemoAccountBar from './DemoAccountBar';
import Navbar from './Navbar';
import Footer from './Footer';
import FloatingAssistant from './FloatingAssistant';
import Spinner from './ui/Spinner';

// Shared frame for every page.
// Suspense shows a spinner while a lazy-loaded page downloads; the navbar stays visible.
export default function Layout() {
  return (
    <div className="flex min-h-svh flex-col">
      <EmergencyBar />
      <DemoAccountBar />
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="flex justify-center py-24 text-slate-400">
              <Spinner className="h-6 w-6" />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <FloatingAssistant />
    </div>
  );
}
