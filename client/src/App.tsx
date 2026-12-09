import { Routes, Route, useLocation } from 'react-router-dom';
import TopBar from './components/TopBar';
import Nav from './components/Nav';
import Footer from './components/Footer';
import Landing from './pages/Landing';
import Book from './pages/Book';
import MyBookings from './pages/MyBookings';
import Terms from './pages/Terms';
import Manager from './pages/Manager';

export default function App() {
  const { pathname } = useLocation();
  const isManager = pathname.startsWith('/manager');

  // Manager deck is its own full-screen chrome.
  if (isManager) {
    return (
      <Routes>
        <Route path="/manager" element={<Manager />} />
      </Routes>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <Nav />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Book />} />
          <Route path="/book" element={<Book />} />
          <Route path="/welcome" element={<Landing />} />
          <Route path="/me" element={<MyBookings />} />
          <Route path="/terms" element={<Terms />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
