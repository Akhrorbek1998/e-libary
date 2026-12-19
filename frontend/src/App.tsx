import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Login from "./Login";
import Catalog from "./Catalog";
import Staff from "./Staff";
import Admin from "./Admin";
import Dashboard from "./Dashboard";
import Profile from "./Profile";
import BookDetail from "./BookDetail";
import type { ReactNode } from "react";
import MyLoans from "./MyLoans";

// Token bo'lmasa login sahifasiga yuboradi
function Private({ staff }: { staff?: boolean }) {
  if (!localStorage.getItem("token")) return <Navigate to="/login" />;
  if (!staff) return <Catalog />;
  const user = JSON.parse(localStorage.getItem("user") ?? "{}");
  return user.role === "STUDENT" ? <Navigate to="/" /> : <Staff />;
}

// Faqat admin uchun
function AdminOnly({ children }: { children: ReactNode }) {
  const user = JSON.parse(localStorage.getItem("user") ?? "{}");
  return user.role === "ADMIN" ? children : <Navigate to="/" />;
}

// Kirgan foydalanuvchining o'z kitoblari
function MyOnly({ children }: { children: ReactNode }) {
  return localStorage.getItem("token") ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Private />} />
        <Route path="/staff" element={<Private staff />} />
        <Route path="/admin" element={<AdminOnly><Admin /></AdminOnly>} />
        <Route path="/dashboard" element={<AdminOnly><Dashboard /></AdminOnly>} />
        <Route path="/my" element={<MyOnly><MyLoans /></MyOnly>} />
        <Route path="/books/:id" element={<MyOnly><BookDetail /></MyOnly>} />
        <Route path="/profile" element={<MyOnly><Profile /></MyOnly>} />
      </Routes>
    </BrowserRouter>
  );
}
