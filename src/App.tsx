import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import EventTypes from './pages/EventTypes';
import EventForm from './pages/EventForm';
import LessonForm from './pages/LessonForm';
import ReservationForm from './pages/ReservationForm';
import Recurring from './pages/Recurring';
import Staff from './pages/Staff';
import Admin from './pages/Admin';

function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/" element={<Layout />}>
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
      </Routes>
    </BrowserRouter>
  );
}

export default App;
