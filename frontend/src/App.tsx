import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Login from "./Login";
import Catalog from "./Catalog";
import Staff from "./Staff";

// Token bo'lmasa login sahifasiga yuboradi
function Private({ staff }: { staff?: boolean }) {
  if (!localStorage.getItem("token")) return <Navigate to="/login" />;
  if (!staff) return <Catalog />;
  const user = JSON.parse(localStorage.getItem("user") ?? "{}");
  return user.role === "STUDENT" ? <Navigate to="/" /> : <Staff />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Private />} />
        <Route path="/staff" element={<Private staff />} />
      </Routes>
    </BrowserRouter>
  );
}
