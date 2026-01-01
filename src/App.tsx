import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import Layout from './components/Layout';
import UserLayout from './components/UserLayout';
import StaffRoute from './components/StaffRoute';
import ConsumerRoute from './components/ConsumerRoute';
import Dashboard from './pages/Dashboard';
import EventTypes from './pages/EventTypes';
import EventForm from './pages/EventForm';
import LessonForm from './pages/LessonForm';
import ReservationForm from './pages/ReservationForm';
import Recurring from './pages/Recurring';
import Staff from './pages/Staff';
import Admin from './pages/Admin';
import Login from './pages/Login';
import StaffLogin from './pages/StaffLogin';
import SignUp from './pages/SignUp';
import StaffSignUp from './pages/StaffSignUp';
import BrowseEvents from './pages/BrowseEvents';
import BookCourt from './pages/BookCourt';
import MyBookings from './pages/MyBookings';
import Profile from './pages/Profile';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/admin-dashboard" element={<StaffRoute><Layout /></StaffRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="event-types" element={<EventTypes />} />
            <Route path="events/new" element={<EventForm />} />
            <Route path="events/:id" element={<EventForm />} />
            <Route path="lessons/new" element={<LessonForm />} />
            <Route path="lessons/:id" element={<LessonForm />} />
            <Route path="reservations/new" element={<ReservationForm />} />
            <Route path="reservations/:id" element={<ReservationForm />} />
            <Route path="recurring" element={<Recurring />} />
            <Route path="staff" element={<Staff />} />
            <Route path="admin" element={<Admin />} />
          </Route>

          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />

          <Route path="/user" element={<ConsumerRoute><UserLayout /></ConsumerRoute>}>
            <Route index element={<Navigate to="/user/browse-events" replace />} />
            <Route path="browse-events" element={<BrowseEvents />} />
            <Route path="book-court" element={<BookCourt />} />
            <Route path="my-bookings" element={<MyBookings />} />
            <Route path="profile" element={<Profile />} />
          </Route>
          <Route path="/admin-dashboard/login" element={<StaffLogin />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/admin-dashboard/signup" element={<StaffSignUp />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
