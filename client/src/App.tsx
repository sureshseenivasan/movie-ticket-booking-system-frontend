import {BrowserRouter, Routes,Route,} from "react-router-dom";

import { AuthProvider,} from "./context/AuthContext";


import Navbar from "./components/Navbar";

import Home from "./pages/Home";

import Login from "./pages/Login";

import Register from "./pages/Register";

import MovieDetails from "./pages/MovieDetails";

import SeatSelection from "./pages/SeatSelection";

import Checkout from "./pages/Checkout";

import MyBookings from "./pages/Mybookings";
import AdminPosters from "./pages/AdminPosters";
import UserOnly from "./components/UserOnly";
import OwnerRegister from "./pages/OwnerRegister";
import OwnerDashboard from "./pages/OwnerDashboard";
import AdminDashboard from "./pages/AdminDashboard";


function App() {

  return (

    <BrowserRouter>

      <AuthProvider>

        <div className="min-h-screen bg-slate-50">

          <Navbar />


            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/movies/:id" element={<MovieDetails />} />

              <Route path="/seats/:showtimeId" element={<UserOnly><SeatSelection /></UserOnly>} />
              <Route path="/checkout/:showtimeId" element={<UserOnly><Checkout /></UserOnly>} />
              <Route path="/bookings" element={<UserOnly><MyBookings /></UserOnly>} />

              <Route path="/admin/posters" element={<AdminPosters />} />
              <Route path="/register/owner" element={<OwnerRegister />} />
              <Route path="/owner" element={<OwnerDashboard />} />
              <Route path="/admin" element={<AdminDashboard />} />
            </Routes>


        </div>

      </AuthProvider>

    </BrowserRouter>

  );
}

export default App;
