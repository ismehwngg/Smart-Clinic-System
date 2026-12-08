import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  UserPlus,
  Activity,
  Calendar,
  Search,
  RotateCcw,
  Download,
  Phone,
  MapPin,
  FileText,
  Edit3,
  Trash2,
  X,
  Eye,
  CalendarPlus,
  Clock,
  Stethoscope,
  AlertTriangle,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import ConfirmModal from "../../components/common/ConfirmModal";

const getInitial = (name) => {
  if (!name) return "P";
  const parts = name.trim().split(" ");
  return parts[parts.length - 1].charAt(0).toUpperCase();
};

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // State bộ lọc & tìm kiếm
  const [searchTerm, setSearchTerm] = useState("");
  const [genderFilter, setGenderFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // State cho Panel chi tiết bên phải (Master-Detail View)
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [activeTab, setActiveTab] = useState("overview"); // 'overview' | 'medical' | 'visits'

  // State cho Modal xóa
  const [deleteId, setDeleteId] = useState(null);

  const userStr = localStorage.getItem("user");
  const currentUser = userStr ? JSON.parse(userStr) : null;
  const role = currentUser?.role || "Receptionist";

  const fetchData = async (showToast = false) => {
    setIsLoading(true);
    try {
      const [patientsRes, appointmentsRes] = await Promise.all([
        api.get("/patients"),
        api.get("/appointments"),
      ]);

      const patientList = patientsRes.data || [];
      setPatients(patientList);
      setAppointments(appointmentsRes.data || []);

      if (patientList.length > 0 && !selectedPatient) {
        setSelectedPatient(patientList[0]);
      } else if (selectedPatient) {
        const updated = patientList.find((p) => p.id === selectedPatient.id);
        setSelectedPatient(updated || patientList[0] || null);
      }

      if (showToast) toast.success("Đã làm mới danh bạ bệnh nhân!");
    } catch (error) {
      console.error("Lỗi khi tải dữ liệu bệnh nhân:", error);
      toast.error("Không thể tải danh sách bệnh nhân!");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const calculateAge = (dob) => {
    if (!dob) return null;
    const year = parseInt(dob.split("-")[0], 10);
    if (isNaN(year)) return null;
    const age = new Date().getFullYear() - year;
    return age >= 0 ? age : null;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "Chưa cập nhật";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  };

  const getPatientAppointments = (patient) => {
    if (!patient) return [];
    return appointments.filter(
      (app) =>
        String(app.patientId) === String(patient.id) ||
        (app.patientName &&
          patient.fullName &&
          app.patientName.toLowerCase() === patient.fullName.toLowerCase()),
    );
  };

  const getPatientTreatmentStatus = (patient) => {
    const pApps = getPatientAppointments(patient);
    if (pApps.length === 0) {
      return {
        key: "New",
        label: "Mới tiếp nhận",
        classes: "bg-slate-100 text-slate-700 border border-slate-200",
      };
    }
    const hasActive = pApps.some(
      (a) => a.status === "Scheduled" || a.status === "Confirmed",
    );
    if (hasActive) {
      return {
        key: "InProgress",
        label: "Đang theo dõi",
        classes: "bg-teal-50 text-teal-700 border border-teal-200/80",
      };
    }
    const hasCompleted = pApps.some((a) => a.status === "Completed");
    if (hasCompleted) {
      return {
        key: "Completed",
        label: "Đã hoàn thành",
        classes: "bg-emerald-50 text-emerald-700 border border-emerald-200/80",
      };
    }
    return {
      key: "New",
      label: "Mới tiếp nhận",
      classes: "bg-slate-100 text-slate-700 border border-slate-200",
    };
  };

  const renderVisitStatusBadge = (status) => {
    const map = {
      Scheduled: {
        label: "Chờ xác nhận",
        classes: "bg-blue-50 text-blue-700 border-blue-200/70",
      },
      Confirmed: {
        label: "Đã xác nhận",
        classes: "bg-amber-50 text-amber-700 border-amber-200/70",
      },
      Completed: {
        label: "Hoàn thành",
        classes: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
      },
      Cancelled: {
        label: "Đã hủy",
        classes: "bg-red-50 text-red-700 border-red-200/70",
      },
    };
    const curr = map[status] || {
      label: status,
      classes: "bg-slate-100 text-slate-700 border-slate-200",
    };
    return (
      <span
        className={`px-2 py-0.5 rounded-md border text-xs font-medium shrink-0 ${curr.classes}`}
      >
        {curr.label}
      </span>
    );
  };

  const getLastVisitInfo = (patient) => {
    const pApps = getPatientAppointments(patient);
    if (pApps.length === 0) {
      return { doctor: "Chưa phân công", lastDate: "Chưa có lịch khám" };
    }
    const sorted = [...pApps].sort(
      (a, b) => new Date(b.date) - new Date(a.date),
    );
    return {
      doctor: sorted[0].doctorName || "Bác sĩ đa khoa",
      lastDate: formatDate(sorted[0].date),
    };
  };

  // Tính 4 chỉ số KPI
  const totalPatientsCount = patients.length;
  const patientsWithMedicalNotes = patients.filter(
    (p) =>
      (p.medicalHistory &&
        p.medicalHistory.trim() !== "" &&
        p.medicalHistory !== "Không có") ||
      (p.allergies && p.allergies.trim() !== "" && p.allergies !== "Không có"),
  ).length;
  const activeTreatmentsCount = patients.filter(
    (p) => getPatientTreatmentStatus(p).key === "InProgress",
  ).length;
  const todayStr = new Date().toISOString().split("T")[0];
  const appointmentsTodayCount =
    appointments.filter((a) => a.date === todayStr).length ||
    appointments.filter(
      (a) => a.status === "Scheduled" || a.status === "Confirmed",
    ).length;

  // Lọc danh sách bệnh nhân
  const filteredPatients = patients.filter((p) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      (p.fullName || "").toLowerCase().includes(q) ||
      (p.phone || "").includes(searchTerm) ||
      String(p.id || "")
        .toLowerCase()
        .includes(q);

    const matchesGender = genderFilter === "All" || p.gender === genderFilter;
    const statusObj = getPatientTreatmentStatus(p);
    const matchesStatus =
      statusFilter === "All" || statusObj.key === statusFilter;

    return matchesSearch && matchesGender && matchesStatus;
  });

  const handleConfirmDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/patients/${deleteId}`);
      toast.success("Đã xóa hồ sơ bệnh nhân thành công!");
      const remaining = patients.filter((p) => p.id !== deleteId);
      setPatients(remaining);
      if (selectedPatient?.id === deleteId) {
        setSelectedPatient(remaining[0] || null);
      }
    } catch (error) {
      console.error("Lỗi khi xóa bệnh nhân:", error);
      toast.error("Không thể xóa hồ sơ bệnh nhân này!");
    } finally {
      setDeleteId(null);
    }
  };

  const handleExportCSV = () => {
    if (patients.length === 0) {
      toast.error("Không có dữ liệu để xuất!");
      return;
    }
    const headers = [
      "Mã BN",
      "Họ và Tên",
      "Số điện thoại",
      "Giới tính",
      "Ngày sinh",
      "Địa chỉ",
      "Dị ứng",
      "Tiền sử bệnh",
    ];
    const rows = patients.map((p) => [
      p.id,
      `"${p.fullName || ""}"`,
      `"${p.phone || ""}"`,
      p.gender || "",
      p.dateOfBirth || p.dob || "",
      `"${p.address || ""}"`,
      `"${p.allergies || "Không có"}"`,
      `"${p.medicalHistory || "Không có"}"`,
    ]);

    const csvContent =
      "\uFEFF" +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `Danh_ba_benh_nhan_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Đã xuất file Excel (CSV) thành công!");
  };

  if (isLoading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Đang tải danh bạ hồ sơ bệnh nhân...
      </div>
    );
  }

  return (
    <>
      <div className="space-y-5">
        {/* 1. 4 THẺ CHỈ SỐ KPI */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Tổng bệnh nhân
              </p>
              <p className="text-2xl font-semibold text-slate-900 mt-1">
                {totalPatientsCount}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Hồ sơ đang lưu trữ
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Đang theo dõi
              </p>
              <p className="text-2xl font-semibold text-slate-900 mt-1">
                {activeTreatmentsCount}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Có lịch hẹn sắp tới
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Lưu ý bệnh sử
              </p>
              <p className="text-2xl font-semibold text-slate-900 mt-1">
                {patientsWithMedicalNotes}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Có bệnh nền / dị ứng
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Ca khám chờ xử lý
              </p>
              <p className="text-2xl font-semibold text-slate-900 mt-1">
                {appointmentsTodayCount}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Lịch hẹn đang hoạt động
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* 2. BỐ CỤC MASTER-DETAIL (BẢNG + TOOLBAR BÊN TRÁI, CHI TIẾT BÊN PHẢI) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* CỘT TRÁI: BẢNG DANH SÁCH BỆNH NHÂN */}
          <div
            className={`${
              selectedPatient ? "lg:col-span-8" : "lg:col-span-12"
            } bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden transition-all`}
          >
            {/* Toolbar gộp liền đầu bảng */}
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Tìm tên, SĐT hoặc mã BN..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 cursor-pointer"
                >
                  <option value="All">Tất cả trạng thái</option>
                  <option value="InProgress">Đang theo dõi</option>
                  <option value="Completed">Đã hoàn thành</option>
                  <option value="New">Mới tiếp nhận</option>
                </select>

                <select
                  value={genderFilter}
                  onChange={(e) => setGenderFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 cursor-pointer"
                >
                  <option value="All">Tất cả giới tính</option>
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    setGenderFilter("All");
                    setStatusFilter("All");
                    fetchData(true);
                  }}
                  title="Đặt lại bộ lọc"
                  className="p-2 rounded-lg bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 border border-slate-200 transition-colors cursor-pointer focus:outline-none"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium transition-colors cursor-pointer focus:outline-none"
                >
                  <Download className="w-3.5 h-3.5 text-teal-600" />
                  <span>Xuất CSV</span>
                </button>

                {(role === "Admin" || role === "Receptionist") && (
                  <Link
                    to="/patients/create"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium shadow-sm transition-colors whitespace-nowrap"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Thêm bệnh nhân</span>
                  </Link>
                )}
              </div>
            </div>

            {filteredPatients.length === 0 ? (
              <div className="py-14 text-center text-slate-500 text-sm">
                Không tìm thấy hồ sơ bệnh nhân nào khớp với bộ lọc hiện tại.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">Bệnh nhân</th>
                      <th className="py-3 px-4">Số điện thoại</th>
                      <th className="py-3 px-4">Ngày sinh</th>
                      <th className="py-3 px-4">Bác sĩ phụ trách</th>
                      <th className="py-3 px-4">Trạng thái</th>
                      <th className="py-3 px-4">Lần khám cuối</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredPatients.map((patient) => {
                      const isSelected = selectedPatient?.id === patient.id;
                      const dob = patient.dateOfBirth || patient.dob;
                      const age = calculateAge(dob);
                      const statusInfo = getPatientTreatmentStatus(patient);
                      const visitInfo = getLastVisitInfo(patient);

                      return (
                        <tr
                          key={patient.id}
                          onClick={() => setSelectedPatient(patient)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? "bg-teal-50/50 border-l-[3px] border-l-teal-600"
                              : "hover:bg-slate-50/80 border-l-[3px] border-l-transparent"
                          }`}
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-9 h-9 rounded-lg flex items-center justify-center font-semibold text-xs shrink-0 border ${
                                  isSelected
                                    ? "bg-teal-600 text-white border-teal-600"
                                    : "bg-slate-100 text-slate-700 border-slate-200/80"
                                }`}
                              >
                                {getInitial(patient.fullName)}
                              </div>
                              <div className="min-w-0">
                                <p
                                  className={`font-semibold text-sm truncate ${
                                    isSelected
                                      ? "text-teal-800"
                                      : "text-slate-900"
                                  }`}
                                >
                                  {patient.fullName}
                                </p>
                                <p className="text-xs text-slate-500 font-mono">
                                  #{patient.id}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-slate-700 font-mono text-[13px]">
                            {patient.phone || "---"}
                          </td>

                          <td className="py-3.5 px-4">
                            <p className="text-slate-800 text-[13px] font-medium">
                              {formatDate(dob)}
                            </p>
                            <p className="text-xs text-slate-500">
                              {age !== null
                                ? `${age} tuổi`
                                : patient.gender || "---"}
                            </p>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-700">
                              <Stethoscope className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[140px]">
                                {visitInfo.doctor}
                              </span>
                            </span>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium ${statusInfo.classes}`}
                            >
                              {statusInfo.label}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-[13px] text-slate-600 whitespace-nowrap">
                            {visitInfo.lastDate}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* CỘT PHẢI: KHUNG CHI TIẾT BỆNH NHÂN */}
          {selectedPatient && (
            <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 sticky top-6">
              {/* Header Panel */}
              <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900">
                  Hồ sơ nhanh
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedPatient(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none"
                  title="Đóng bảng chi tiết"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Thông tin tổng quan bệnh nhân */}
              <div className="flex items-center gap-3.5 py-4 border-b border-slate-100">
                <div className="w-14 h-14 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center text-xl font-semibold shrink-0">
                  {getInitial(selectedPatient.fullName)}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-base font-semibold text-slate-900 truncate">
                    {selectedPatient.fullName}
                  </h4>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    #{selectedPatient.id} ·{" "}
                    {calculateAge(
                      selectedPatient.dateOfBirth || selectedPatient.dob,
                    ) !== null
                      ? `${calculateAge(selectedPatient.dateOfBirth || selectedPatient.dob)} tuổi`
                      : selectedPatient.gender || "Chưa rõ"}
                  </p>
                  <div className="mt-1.5">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${
                        getPatientTreatmentStatus(selectedPatient).classes
                      }`}
                    >
                      {getPatientTreatmentStatus(selectedPatient).label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Thanh chuyển Tab */}
              <div className="grid grid-cols-3 border-b border-slate-100 text-xs font-medium text-center mt-2 mb-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("overview")}
                  className={`py-2.5 border-b-2 transition-colors cursor-pointer focus:outline-none ${
                    activeTab === "overview"
                      ? "border-teal-600 text-teal-700 font-semibold"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Tổng quan
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("medical")}
                  className={`py-2.5 border-b-2 transition-colors cursor-pointer focus:outline-none ${
                    activeTab === "medical"
                      ? "border-teal-600 text-teal-700 font-semibold"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Tiền sử bệnh
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("visits")}
                  className={`py-2.5 border-b-2 transition-colors cursor-pointer focus:outline-none ${
                    activeTab === "visits"
                      ? "border-teal-600 text-teal-700 font-semibold"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Lịch khám ({getPatientAppointments(selectedPatient).length})
                </button>
              </div>

              {/* Nội dung Tab 1: Tổng quan */}
              {activeTab === "overview" && (
                <div className="space-y-3 text-[13px]">
                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-500 flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" /> Điện
                      thoại
                    </span>
                    <span className="font-medium text-slate-900 font-mono">
                      {selectedPatient.phone || "Chưa cập nhật"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-500 flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-slate-400" /> Giới tính
                    </span>
                    <span className="font-medium text-slate-900">
                      {selectedPatient.gender || "Chưa cập nhật"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-500 flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" /> Ngày
                      sinh
                    </span>
                    <span className="font-medium text-slate-900">
                      {formatDate(
                        selectedPatient.dateOfBirth || selectedPatient.dob,
                      )}
                    </span>
                  </div>

                  <div className="flex items-start justify-between py-2 gap-4">
                    <span className="text-slate-500 flex items-center gap-2 shrink-0">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" /> Địa chỉ
                    </span>
                    <span className="font-medium text-slate-900 text-right">
                      {selectedPatient.address || "Chưa cập nhật"}
                    </span>
                  </div>
                </div>
              )}

              {/* Nội dung Tab 2: Tiền sử bệnh & Dị ứng */}
              {activeTab === "medical" && (
                <div className="space-y-3 text-[13px]">
                  {selectedPatient.allergies &&
                    selectedPatient.allergies.trim() !== "" &&
                    selectedPatient.allergies !== "Không có" && (
                      <div className="p-3.5 rounded-lg bg-rose-50/70 border border-rose-200/70">
                        <p className="text-xs font-semibold text-rose-800 flex items-center gap-1.5 mb-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> Cảnh báo dị
                          ứng
                        </p>
                        <p className="text-slate-800 leading-relaxed">
                          {selectedPatient.allergies}
                        </p>
                      </div>
                    )}

                  <div className="p-3.5 rounded-lg bg-amber-50/60 border border-amber-200/70">
                    <p className="text-xs font-semibold text-amber-800 flex items-center gap-1.5 mb-1">
                      <FileText className="w-3.5 h-3.5" /> Tiền sử bệnh lý
                    </p>
                    <p className="text-slate-700 leading-relaxed">
                      {selectedPatient.medicalHistory ||
                        "Bệnh nhân chưa ghi nhận tiền sử bệnh lý đặc biệt."}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/70">
                    <p className="text-xs text-slate-500 mb-0.5">
                      Bác sĩ theo dõi gần nhất
                    </p>
                    <p className="font-medium text-slate-900">
                      {getLastVisitInfo(selectedPatient).doctor}
                    </p>
                  </div>
                </div>
              )}

              {/* Nội dung Tab 3: Lịch khám */}
              {activeTab === "visits" && (
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {getPatientAppointments(selectedPatient).length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-8 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                      Bệnh nhân chưa có lịch hẹn khám nào.
                    </p>
                  ) : (
                    getPatientAppointments(selectedPatient).map((app) => (
                      <div
                        key={app.id}
                        className="p-3 rounded-lg bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">
                            {app.doctorName}
                          </p>
                          <p className="text-slate-500 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" /> {app.time} ·{" "}
                            {formatDate(app.date)}
                          </p>
                        </div>
                        {renderVisitStatusBadge(app.status)}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Cụm nút thao tác ở đáy Panel */}
              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to={`/patients/${selectedPatient.id}`}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-semibold transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" /> Hồ sơ đầy đủ
                  </Link>

                  <Link
                    to="/appointments/create"
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium shadow-sm transition-colors"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" /> Đặt lịch khám
                  </Link>
                </div>

                {(role === "Admin" || role === "Receptionist") && (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to={`/patients/edit/${selectedPatient.id}`}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium border border-slate-200 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Chỉnh sửa
                    </Link>

                    {role === "Admin" && (
                      <button
                        type="button"
                        onClick={() => setDeleteId(selectedPatient.id)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-white hover:bg-red-50 text-red-600 text-xs font-medium border border-red-200 transition-colors cursor-pointer focus:outline-none"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Xóa hồ sơ
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal xác nhận xóa */}
      <ConfirmModal
        isOpen={Boolean(deleteId)}
        title="Xác nhận xóa hồ sơ bệnh nhân"
        message="Bạn có chắc chắn muốn xóa hồ sơ bệnh nhân này khỏi hệ thống? Thao tác này không thể hoàn tác."
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
        onClose={() => setDeleteId(null)}
      />
    </>
  );
}
