import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import MainLayout from "../components/layout/MainLayout";
import Dashboard from "../pages/Dashboard";

import Patients from "../pages/Patients";
import CreatePatient from "../pages/Patients/Create";
import EditPatient from "../pages/Patients/Edit";
import PatientDetail from "../pages/Patients/Detail";

import Doctors from "../pages/Doctors";
import CreateDoctor from "../pages/Doctors/Create";
import EditDoctor from "../pages/Doctors/Edit";

import Appointments from "../pages/Appointments";
import CreateAppointment from "../pages/Appointments/Create";
import EditAppointment from "../pages/Appointments/Edit";

import Users from "../pages/Users";
import UserForm from "../pages/Users/UserForm";

import Login from "../pages/Login";
import Register from "../pages/Register";
import PatientPortal from "../pages/PatientPortal";
import Statistics from "../pages/Statistics";
import Invoices from "../pages/Invoices";
import Medicines from "../pages/Medicines";
import Labs from "../pages/Labs";
import Inpatient from "../pages/Inpatient";

// Chặn người chưa đăng nhập (về /login) và chặn Bệnh nhân vào trang nội bộ (về /portal)
const StaffRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  if (!token) return <Navigate to="/login" replace />;
  if (user.role === "Patient") return <Navigate to="/portal" replace />;

  return children;
};

export default function AppRoutes() {
  return (
    <>
      <Toaster
        position="top-right"
        reverseOrder={false}
        toastOptions={{
          duration: 3000,
          style: {
            background: "#fff",
            color: "#1f2937",
            boxShadow:
              "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
            borderRadius: "10px",
            padding: "12px 16px",
            fontSize: "14px",
            fontWeight: "500",
          },
          success: {
            iconTheme: {
              primary: "#10b981",
              secondary: "#fff",
            },
          },
          error: {
            iconTheme: {
              primary: "#ef4444",
              secondary: "#fff",
            },
          },
        }}
      />

      <Routes>
        {/* Đường dẫn gốc -> Dashboard (StaffRoute sẽ tự điều hướng sang /portal nếu là Bệnh nhân, hoặc /login nếu chưa đăng nhập) */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Các trang độc lập (KHÔNG dùng MainLayout / Sidebar nhân sự) */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/portal" element={<PatientPortal />} />

        {/* Khu vực nội bộ của Nhân sự bệnh viện (bọc bởi StaffRoute + MainLayout) */}
        <Route
          element={
            <StaffRoute>
              <MainLayout />
            </StaffRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/statistics" element={<Statistics />} />

          {/* Bệnh nhân */}
          <Route path="/patients" element={<Patients />} />
          <Route path="/patients/create" element={<CreatePatient />} />
          <Route path="/patients/edit/:id" element={<EditPatient />} />
          <Route path="/patients/:id" element={<PatientDetail />} />

          {/* Bác sĩ */}
          <Route path="/doctors" element={<Doctors />} />
          <Route path="/doctors/create" element={<CreateDoctor />} />
          <Route path="/doctors/edit/:id" element={<EditDoctor />} />

          {/* Lịch hẹn */}
          <Route path="/appointments" element={<Appointments />} />
          <Route path="/appointments/create" element={<CreateAppointment />} />
          <Route path="/appointments/edit/:id" element={<EditAppointment />} />

          {/* Hóa đơn & Viện phí */}
          <Route path="/invoices" element={<Invoices />} />

          {/* Quản lý tài khoản nhân sự */}
          <Route path="/users" element={<Users />} />
          <Route path="/users/create" element={<UserForm />} />
          <Route path="/users/edit/:id" element={<UserForm />} />

          {/* Quản lý thuốc */}
          <Route path="/medicines" element={<Medicines />} />
          {/* Quản lý cận lâm sàng */}
          <Route path="/labs" element={<Labs />} />
          {/* Quản lý nội trú */}
          <Route path="/inpatient" element={<Inpatient />} />
        </Route>

        {/* Điều hướng mọi đường dẫn không tồn tại về trang gốc */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
