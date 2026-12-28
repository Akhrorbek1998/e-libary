import { lazy, Suspense } from "react";
import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Login from "./Login";
import Catalog from "./Catalog";

// Og'ir sahifalar (grafiklar, panel) faqat kerak bo'lganda yuklanadi
const Staff = lazy(() => import("./Staff"));
const Admin = lazy(() => import("./Admin"));
const Dashboard = lazy(() => import("./Dashboard"));
const Profile = lazy(() => import("./Profile"));
const BookDetail = lazy(() => import("./BookDetail"));
const MyLoans = lazy(() => import("./MyLoans"));

const readUser = () => JSON.parse(localStorage.getItem("user") ?? "{}");

// Token bo'lmasa login sahifasiga yuboradi
function Authed({ children }: { children: ReactNode }) {
  return localStorage.getItem("token") ? children : <Navigate to="/login" />;
}

// Faqat kutubxonachi va admin uchun
function StaffOnly({ children }: { children: ReactNode }) {
  if (!localStorage.getItem("token")) return <Navigate to="/login" />;
  return readUser().role === "STUDENT" ? <Navigate to="/" /> : children;
}

// Faqat admin uchun
function AdminOnly({ children }: { children: ReactNode }) {
  if (!localStorage.getItem("token")) return <Navigate to="/login" />;
  return readUser().role === "ADMIN" ? children : <Navigate to="/" />;
}

const Loading = () => <p className="p-10 text-center text-slate-500">Yuklanmoqda...</p>;

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Authed><Catalog /></Authed>} />
          <Route path="/staff" element={<StaffOnly><Staff /></StaffOnly>} />
          <Route path="/admin" element={<AdminOnly><Admin /></AdminOnly>} />
          <Route path="/dashboard" element={<AdminOnly><Dashboard /></AdminOnly>} />
          <Route path="/my" element={<Authed><MyLoans /></Authed>} />
          <Route path="/books/:id" element={<Authed><BookDetail /></Authed>} />
          <Route path="/profile" element={<Authed><Profile /></Authed>} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
