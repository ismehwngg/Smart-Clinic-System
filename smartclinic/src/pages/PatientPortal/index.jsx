import { useState, useEffect, useMemo } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import {
  Activity,
  Calendar,
  CalendarPlus,
  Receipt,
  UserCircle,
  LogOut,
  Clock,
  Stethoscope,
  Pill,
  FileText,
  ShieldCheck,
  X,
  CheckCircle2,
  AlertCircle,
  HeartPulse,
  Scale,
  Ban,
  Save,
  Eye,
  FlaskConical,
  AlertTriangle,
  BedDouble,
  Thermometer,
  Wind,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import ConfirmModal from "../../components/common/ConfirmModal";

const TIME_SLOTS = [
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
];

const STATUS_MAP = {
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

const formatDate = (dateStr) => {
  if (!dateStr) return "---";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const formatCurrency = (val) =>
  `${(Number(val) || 0).toLocaleString("vi-VN")}đ`;

export default function PatientPortal() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const userStr = localStorage.getItem("user");
  const currentUser = userStr ? JSON.parse(userStr) : null;

  const [activeTab, setActiveTab] = useState("appointments"); // 'appointments' | 'booking' | 'invoices' | 'profile'
  const [isLoading, setIsLoading] = useState(true);

  // Dữ liệu từ API
  const [profile, setProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [invoices, setInvoices] = useState([]);

  // Bộ lọc & Modal xem chi tiết
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedApp, setSelectedApp] = useState(null);
  const [cancelAppId, setCancelAppId] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // State Form đặt lịch khám
  const [specialtyFilter, setSpecialtyFilter] = useState("All");
  const [bookingForm, setBookingForm] = useState({
    doctorId: "",
    date: new Date().toISOString().split("T")[0],
    time: "09:00",
    reason: "",
  });
  const [isBooking, setIsBooking] = useState(false);

  // State Form cập nhật hồ sơ cá nhân
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    phone: "",
    dob: "",
    gender: "Nam",
    address: "",
    allergies: "",
    medicalHistory: "",
    bhytNumber: "",
    bhytRate: 0,
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [labOrders, setLabOrders] = useState([]);

  const [admissions, setAdmissions] = useState([]);

  if (!token || !currentUser) {
    return <Navigate to="/login" replace />;
  }
  if (currentUser.role !== "Patient") {
    return <Navigate to="/dashboard" replace />;
  }

  const fetchPortalData = async () => {
    setIsLoading(true);
    try {
      const requests = [
        api.get("/appointments"),
        api.get("/doctors"),
        api.get("/invoices"),
        api.get("/labs"),
        api.get("/inpatient/admissions"),
      ];
      if (currentUser?.patientId) {
        requests.push(api.get(`/patients/${currentUser.patientId}`));
      }

      const [appsRes, docsRes, invRes, labsRes, admRes, profRes] =
        await Promise.all(requests);

      const appList = (appsRes.data || []).sort(
        (a, b) =>
          new Date(`${b.date}T${b.time || "00:00"}`) -
          new Date(`${a.date}T${a.time || "00:00"}`),
      );
      setAppointments(appList);
      setDoctors(docsRes.data || []);
      setInvoices(invRes.data || []);
      setLabOrders(labsRes?.data || []);
      setAdmissions(admRes?.data || []);

      if (profRes?.data) {
        const p = profRes.data;
        setProfile(p);
        setProfileForm({
          fullName: p.fullName || "",
          phone: p.phone || "",
          dob: p.dob || "",
          gender: p.gender || "Nam",
          address: p.address || "",
          allergies: p.allergies || "",
          medicalHistory: p.medicalHistory || "",
          bhytNumber: p.bhytNumber || "",
          bhytRate: Number(p.bhytRate) || 0,
        });
      }
    } catch (error) {
      console.error("Lỗi tải dữ liệu cổng bệnh nhân:", error);
      toast.error("Không thể tải dữ liệu hồ sơ của bạn!");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPortalData();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    toast.success("Đã đăng xuất!");
    navigate("/login");
  };

  // Thống kê nhanh
  const upcomingCount = appointments.filter(
    (a) => a.status === "Scheduled" || a.status === "Confirmed",
  ).length;
  const completedCount = appointments.filter(
    (a) => a.status === "Completed",
  ).length;
  const totalPaid = invoices.reduce((s, inv) => s + (inv.totalAmount || 0), 0);
  const totalBhytSaved = invoices.reduce(
    (s, inv) => s + (inv.bhytDiscount || 0),
    0,
  );

  // Lọc lịch hẹn
  const filteredAppointments = useMemo(() => {
    if (statusFilter === "All") return appointments;
    return appointments.filter((a) => a.status === statusFilter);
  }, [appointments, statusFilter]);

  // Danh sách chuyên khoa
  const specialties = useMemo(() => {
    const set = new Set(doctors.map((d) => d.specialty).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    if (specialtyFilter === "All") return doctors;
    return doctors.filter((d) => d.specialty === specialtyFilter);
  }, [doctors, specialtyFilter]);

  // Xử lý đặt lịch khám mới
  const handleBookAppointment = async (e) => {
    e.preventDefault();
    if (!bookingForm.doctorId) {
      toast.error("Vui lòng chọn bác sĩ muốn khám!");
      return;
    }
    if (!bookingForm.date || !bookingForm.time) {
      toast.error("Vui lòng chọn đầy đủ ngày và giờ khám!");
      return;
    }

    const chosenDoc = doctors.find(
      (d) => String(d.id) === String(bookingForm.doctorId),
    );

    setIsBooking(true);
    try {
      await api.post("/appointments", {
        doctorId: bookingForm.doctorId,
        doctorName: chosenDoc?.fullName || "",
        date: bookingForm.date,
        time: bookingForm.time,
        reason: bookingForm.reason.trim(),
      });

      toast.success(
        "Đặt lịch khám thành công! Lễ tân sẽ sớm xác nhận lịch hẹn.",
      );
      setBookingForm((prev) => ({ ...prev, reason: "" }));
      await fetchPortalData();
      setActiveTab("appointments");
    } catch (error) {
      const msg = error.response?.data?.message || "Không thể đặt lịch hẹn!";
      toast.error(msg);
    } finally {
      setIsBooking(false);
    }
  };

  // Xử lý hủy lịch hẹn
  const handleConfirmCancel = async () => {
    if (!cancelAppId) return;
    try {
      await api.put(`/appointments/${cancelAppId}`, { status: "Cancelled" });
      toast.success("Đã hủy lịch hẹn khám.");
      setAppointments((prev) =>
        prev.map((a) =>
          a.id === cancelAppId ? { ...a, status: "Cancelled" } : a,
        ),
      );
      if (selectedApp?.id === cancelAppId) {
        setSelectedApp((prev) => ({ ...prev, status: "Cancelled" }));
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không thể hủy lịch hẹn này!",
      );
    } finally {
      setCancelAppId(null);
    }
  };

  // Xử lý lưu hồ sơ cá nhân & BHYT
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!currentUser.patientId) return;

    setIsSavingProfile(true);
    try {
      const payload = {
        ...profileForm,
        bhytNumber: profileForm.bhytNumber.trim().toUpperCase(),
        bhytRate: profileForm.bhytNumber.trim()
          ? Number(profileForm.bhytRate) || 0
          : 0,
      };
      const res = await api.put(`/patients/${currentUser.patientId}`, payload);
      setProfile(res.data);

      // Cập nhật lại tên hiển thị trong localStorage nếu bệnh nhân đổi tên
      const updatedUser = { ...currentUser, fullName: res.data.fullName };
      localStorage.setItem("user", JSON.stringify(updatedUser));

      toast.success("Đã cập nhật hồ sơ cá nhân!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Không thể cập nhật hồ sơ!");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const navTabs = [
    {
      key: "appointments",
      label: "Lịch khám & Đơn thuốc",
      icon: Calendar,
      badge: upcomingCount,
    },
    { key: "booking", label: "Đặt lịch khám", icon: CalendarPlus },
    {
      key: "labs",
      label: "Kết quả Cận lâm sàng",
      icon: FlaskConical,
      badge: labOrders.length,
    },
    {
      key: "inpatient",
      label: "Giường lưu & theo dõi",
      icon: BedDouble,
      badge: admissions.length,
    },
    {
      key: "invoices",
      label: "Viện phí & Hóa đơn",
      icon: Receipt,
      badge: invoices.length,
    },
    { key: "profile", label: "Hồ sơ & BHYT", icon: UserCircle },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* TOP NAVIGATION BAR */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-teal-600 text-white flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <span className="text-base font-semibold tracking-tight text-slate-900">
                SmartClinic
              </span>
              <span className="hidden sm:inline-block ml-2 px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200/70 text-xs font-medium">
                Cổng Bệnh nhân
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-900 leading-tight">
                {profile?.fullName || currentUser.fullName}
              </p>
              <p className="text-xs text-slate-500 font-mono">
                Mã BN: {currentUser.patientId || "---"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-red-50 text-slate-700 hover:text-red-600 border border-slate-200 hover:border-red-200 text-xs font-medium transition-colors cursor-pointer focus:outline-none"
            >
              <LogOut className="w-4 h-4" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>

        {/* Thanh điều hướng Tab */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto border-t border-slate-100">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors cursor-pointer focus:outline-none ${
                  active
                    ? "border-teal-600 text-teal-700"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-xs font-semibold leading-none ${
                      active
                        ? "bg-teal-50 text-teal-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* NỘI DUNG CHÍNH */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {isLoading ? (
          <div className="py-16 text-center text-sm text-slate-500">
            Đang tải hồ sơ y tế của bạn...
          </div>
        ) : (
          <>
            {/* 4 THẺ TÓM TẮT NHANH */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Lịch hẹn sắp tới
                  </p>
                  <p className="text-2xl font-semibold text-slate-900 mt-1">
                    {upcomingCount}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Lượt khám hoàn thành
                  </p>
                  <p className="text-2xl font-semibold text-slate-900 mt-1">
                    {completedCount}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Mức hưởng BHYT
                  </p>
                  <p className="text-2xl font-semibold text-teal-700 mt-1">
                    {profile?.bhytNumber
                      ? `${profile?.bhytRate || 0}%`
                      : "Chưa có"}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Viện phí đã thanh toán
                  </p>
                  <p className="text-2xl font-semibold text-slate-900 mt-1">
                    {formatCurrency(totalPaid)}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center">
                  <Receipt className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* ============================================================== */}
            {/* TAB 1: LỊCH KHÁM & ĐƠN THUỐC                                   */}
            {/* ============================================================== */}
            {activeTab === "appointments" && (
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { key: "All", label: "Tất cả" },
                      { key: "Scheduled", label: "Chờ xác nhận" },
                      { key: "Confirmed", label: "Đã xác nhận" },
                      { key: "Completed", label: "Hoàn thành" },
                      { key: "Cancelled", label: "Đã hủy" },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setStatusFilter(opt.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer focus:outline-none ${
                          statusFilter === opt.key
                            ? "bg-teal-600 text-white"
                            : "bg-slate-50 text-slate-700 border border-slate-200/80 hover:bg-slate-100"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab("booking")}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium shadow-sm transition-colors cursor-pointer focus:outline-none shrink-0"
                  >
                    <CalendarPlus className="w-4 h-4" />
                    <span>Đặt lịch khám mới</span>
                  </button>
                </div>

                {filteredAppointments.length === 0 ? (
                  <div className="py-14 text-center text-sm text-slate-500">
                    Chưa có lịch hẹn khám nào ở mục này.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredAppointments.map((app) => {
                      const st = STATUS_MAP[app.status] || {
                        label: app.status,
                        classes: "bg-slate-100 text-slate-700 border-slate-200",
                      };
                      const canCancel =
                        app.status === "Scheduled" ||
                        app.status === "Confirmed";

                      return (
                        <div
                          key={app.id}
                          className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            <div className="px-2.5 py-2 rounded-lg bg-teal-50 border border-teal-100 text-center shrink-0 min-w-[74px]">
                              <p className="text-sm font-semibold text-teal-800 font-mono">
                                {app.time}
                              </p>
                              <p className="text-xs text-teal-700 mt-0.5">
                                {formatDate(app.date)}
                              </p>
                            </div>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold text-slate-900">
                                  BS. {app.doctorName}
                                </p>
                                <span
                                  className={`px-2 py-0.5 rounded-md text-xs font-medium border ${st.classes}`}
                                >
                                  {st.label}
                                </span>
                                {app.prescription?.length > 0 && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200/70">
                                    <Pill className="w-3 h-3 text-teal-600" />
                                    {app.prescription.length} thuốc
                                  </span>
                                )}
                              </div>

                              <p className="text-xs text-slate-600 mt-1">
                                {app.reason || "Khám tổng quát"}
                              </p>
                              <p className="text-xs text-slate-400 font-mono mt-0.5">
                                Mã lịch: {app.id}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            <button
                              type="button"
                              onClick={() => setSelectedApp(app)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium transition-colors cursor-pointer focus:outline-none"
                            >
                              <Eye className="w-3.5 h-3.5 text-teal-600" />
                              <span>Chi tiết & Đơn thuốc</span>
                            </button>

                            {canCancel && (
                              <button
                                type="button"
                                onClick={() => setCancelAppId(app.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs font-medium transition-colors cursor-pointer focus:outline-none"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>Hủy lịch</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 2: ĐẶT LỊCH KHÁM TRỰC TUYẾN                                */}
            {/* ============================================================== */}
            {activeTab === "booking" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Cột trái: Chọn bác sĩ theo chuyên khoa */}
                <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        1. Chọn bác sĩ khám
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Lọc theo chuyên khoa phù hợp với triệu chứng của bạn
                      </p>
                    </div>
                  </div>

                  {/* Bộ lọc chuyên khoa */}
                  <div className="flex flex-wrap gap-1.5">
                    {specialties.map((spec) => (
                      <button
                        key={spec}
                        type="button"
                        onClick={() => setSpecialtyFilter(spec)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer focus:outline-none ${
                          specialtyFilter === spec
                            ? "bg-teal-600 text-white"
                            : "bg-slate-50 text-slate-700 border border-slate-200/80 hover:bg-slate-100"
                        }`}
                      >
                        {spec === "All" ? "Tất cả chuyên khoa" : spec}
                      </button>
                    ))}
                  </div>

                  {/* Danh sách bác sĩ */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                    {filteredDoctors.map((doc) => {
                      const isSelected =
                        String(bookingForm.doctorId) === String(doc.id);
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() =>
                            setBookingForm((prev) => ({
                              ...prev,
                              doctorId: doc.id,
                            }))
                          }
                          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer focus:outline-none ${
                            isSelected
                              ? "border-teal-600 bg-teal-50/50 shadow-xs"
                              : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900">
                              BS. {doc.fullName}
                            </p>
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                            )}
                          </div>
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200/60 text-xs font-medium">
                            {doc.specialty}
                          </span>
                          {doc.experience && (
                            <p className="text-xs text-slate-500 mt-2 line-clamp-1">
                              {doc.experience}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Cột phải: Chọn ngày giờ & Lý do khám */}
                <form
                  onSubmit={handleBookAppointment}
                  className="lg:col-span-5 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-4 sticky top-32"
                >
                  <div className="pb-3 border-b border-slate-100">
                    <h2 className="text-base font-semibold text-slate-900">
                      2. Chọn thời gian & Triệu chứng
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Hệ thống tự động kiểm tra chống trùng lịch bác sĩ
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Ngày khám <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      min={new Date().toISOString().split("T")[0]}
                      value={bookingForm.date}
                      onChange={(e) =>
                        setBookingForm((prev) => ({
                          ...prev,
                          date: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Khung giờ khám <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {TIME_SLOTS.map((slot) => {
                        const selected = bookingForm.time === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() =>
                              setBookingForm((prev) => ({
                                ...prev,
                                time: slot,
                              }))
                            }
                            className={`py-2 rounded-lg text-xs font-mono font-medium border transition-colors cursor-pointer focus:outline-none ${
                              selected
                                ? "bg-teal-600 text-white border-teal-600"
                                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-white hover:border-slate-300"
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Lý do khám / Triệu chứng
                    </label>
                    <textarea
                      rows={3}
                      value={bookingForm.reason}
                      onChange={(e) =>
                        setBookingForm((prev) => ({
                          ...prev,
                          reason: e.target.value,
                        }))
                      }
                      placeholder="Mô tả ngắn triệu chứng hoặc nhu cầu tái khám..."
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isBooking}
                    className="w-full py-2.5 px-4 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium shadow-sm transition-colors cursor-pointer disabled:opacity-60 focus:outline-none"
                  >
                    {isBooking
                      ? "Đang gửi yêu cầu..."
                      : "Xác nhận đặt lịch khám"}
                  </button>
                </form>
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 3: VIỆN PHÍ & HÓA ĐƠN CỦA TÔI                              */}
            {/* ============================================================== */}
            {activeTab === "invoices" && (
              <div className="space-y-4">
                {totalBhytSaved > 0 && (
                  <div className="bg-teal-50/70 border border-teal-200/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="inline-flex items-center gap-2 font-medium text-teal-900">
                      <ShieldCheck className="w-4 h-4 text-teal-600" />
                      Tổng chi phí đã được Bảo hiểm Y tế đồng chi trả cho bạn:
                    </span>
                    <span className="font-semibold text-teal-700 font-mono">
                      {formatCurrency(totalBhytSaved)}
                    </span>
                  </div>
                )}

                <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
                  {invoices.length === 0 ? (
                    <div className="py-14 text-center text-sm text-slate-500">
                      Bạn chưa có hóa đơn viện phí nào.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-medium text-slate-500">
                            <th className="py-3 px-5">Mã hóa đơn</th>
                            <th className="py-3 px-4">Ngày thanh toán</th>
                            <th className="py-3 px-4">BHYT chi trả</th>
                            <th className="py-3 px-4">Thực thanh toán</th>
                            <th className="py-3 px-4">Hình thức</th>
                            <th className="py-3 px-5 text-right">Chi tiết</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {invoices.map((inv) => (
                            <tr key={inv.id} className="hover:bg-slate-50/70">
                              <td className="py-3.5 px-5 font-mono text-xs font-semibold text-slate-800">
                                {inv.id}
                              </td>
                              <td className="py-3.5 px-4 text-slate-600 text-xs">
                                {new Date(inv.createdAt).toLocaleString(
                                  "vi-VN",
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-teal-700 font-mono text-xs font-medium">
                                {inv.bhytDiscount > 0
                                  ? `-${formatCurrency(inv.bhytDiscount)} (${inv.bhytRate}%)`
                                  : "0đ"}
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-slate-900 font-mono">
                                {formatCurrency(inv.totalAmount)}
                              </td>
                              <td className="py-3.5 px-4 text-xs text-slate-600">
                                {inv.paymentMethod || "Tiền mặt"}
                              </td>
                              <td className="py-3.5 px-5 text-right">
                                <button
                                  type="button"
                                  onClick={() => setSelectedInvoice(inv)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer focus:outline-none"
                                >
                                  <FileText className="w-3.5 h-3.5 text-teal-600" />
                                  <span>Biên lai</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 4: HỒ SƠ CÁ NHÂN & THẺ BHYT                                */}
            {/* ============================================================== */}
            {activeTab === "profile" && (
              <form
                onSubmit={handleSaveProfile}
                className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
              >
                {/* Cột trái: Thông tin thẻ BHYT */}
                <div className="lg:col-span-4 space-y-4">
                  <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <ShieldCheck className="w-4 h-4 text-teal-600" />
                      <span>Thẻ Bảo hiểm Y tế</span>
                    </div>

                    <div
                      className={`p-4 rounded-xl border ${
                        profileForm.bhytNumber
                          ? "bg-teal-50/70 border-teal-200"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <p className="text-xs text-slate-500">Số thẻ BHYT</p>
                      <p className="text-base font-mono font-semibold text-slate-900 mt-0.5">
                        {profileForm.bhytNumber || "Chưa cập nhật"}
                      </p>
                      <div className="mt-3 pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs">
                        <span className="text-slate-600">
                          Mức hưởng đồng chi trả
                        </span>
                        <span className="font-semibold text-teal-700">
                          {profileForm.bhytNumber
                            ? `${profileForm.bhytRate}%`
                            : "0%"}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Cập nhật mã số thẻ BHYT
                        </label>
                        <input
                          type="text"
                          value={profileForm.bhytNumber}
                          onChange={(e) =>
                            setProfileForm((p) => ({
                              ...p,
                              bhytNumber: e.target.value,
                            }))
                          }
                          placeholder="VD: DN4010123456789"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Mức hưởng BHYT
                        </label>
                        <select
                          value={profileForm.bhytRate}
                          onChange={(e) =>
                            setProfileForm((p) => ({
                              ...p,
                              bhytRate: Number(e.target.value),
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 cursor-pointer"
                        >
                          <option value={0}>Không hưởng (0%)</option>
                          <option value={80}>80%</option>
                          <option value={95}>95%</option>
                          <option value={100}>100%</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cột phải: Thông tin hành chính & Tiền sử y tế */}
                <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 space-y-4">
                  <div className="pb-3 border-b border-slate-100">
                    <h2 className="text-base font-semibold text-slate-900">
                      Thông tin cá nhân & Tiền sử sức khỏe
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Cung cấp chính xác tiền sử dị ứng giúp bác sĩ kê đơn an
                      toàn hơn
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Họ và tên
                      </label>
                      <input
                        type="text"
                        value={profileForm.fullName}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            fullName: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Số điện thoại
                      </label>
                      <input
                        type="tel"
                        value={profileForm.phone}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            phone: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Ngày sinh
                      </label>
                      <input
                        type="date"
                        value={profileForm.dob}
                        onChange={(e) =>
                          setProfileForm((p) => ({ ...p, dob: e.target.value }))
                        }
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Giới tính
                      </label>
                      <select
                        value={profileForm.gender}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            gender: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 cursor-pointer"
                      >
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Địa chỉ
                    </label>
                    <input
                      type="text"
                      value={profileForm.address}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          address: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Tiền sử dị ứng (thuốc, thực phẩm...)
                    </label>
                    <input
                      type="text"
                      value={profileForm.allergies}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          allergies: e.target.value,
                        }))
                      }
                      placeholder="VD: Penicillin, Hải sản..."
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Tiền sử bệnh lý mạn tính
                    </label>
                    <textarea
                      rows={3}
                      value={profileForm.medicalHistory}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          medicalHistory: e.target.value,
                        }))
                      }
                      placeholder="VD: Tăng huyết áp, tiểu đường..."
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 resize-none"
                    />
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSavingProfile}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium shadow-sm transition-colors cursor-pointer disabled:opacity-60 focus:outline-none"
                    >
                      <Save className="w-4 h-4" />
                      <span>
                        {isSavingProfile ? "Đang lưu..." : "Lưu thay đổi"}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {activeTab === "labs" && (
              <div className="space-y-3">
                {labOrders.length === 0 ? (
                  <div className="bg-white rounded-xl p-12 text-center border border-slate-200/80 shadow-sm text-sm text-slate-500">
                    Bạn chưa có phiếu chỉ định xét nghiệm hoặc chẩn đoán hình
                    ảnh nào.
                  </div>
                ) : (
                  labOrders.map((order) => {
                    const isCompleted = order.status === "Completed";
                    const isInProgress = order.status === "InProgress";

                    return (
                      <div
                        key={order.id}
                        className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm space-y-3"
                      >
                        {/* Header phiếu */}
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-[15px] font-semibold text-slate-900">
                                {order.serviceName}
                              </h3>
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium border ${
                                  isCompleted
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                                    : isInProgress
                                      ? "bg-amber-50 text-amber-700 border-amber-200/70"
                                      : "bg-blue-50 text-blue-700 border-blue-200/70"
                                }`}
                              >
                                {isCompleted ? (
                                  <CheckCircle2 className="w-3 h-3" />
                                ) : (
                                  <Clock className="w-3 h-3" />
                                )}
                                {isCompleted
                                  ? "Đã có kết quả"
                                  : isInProgress
                                    ? "Đang thực hiện"
                                    : "Chờ tiếp nhận"}
                              </span>

                              {isCompleted && order.isAbnormal && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-red-50 text-red-700 border border-red-200">
                                  <AlertTriangle className="w-3 h-3" />
                                  Chỉ số cần lưu ý
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-slate-500 mt-1">
                              Mã phiếu:{" "}
                              <span className="font-mono">{order.id}</span> · Ca
                              khám:{" "}
                              <span className="font-mono">
                                #{order.appointmentId}
                              </span>{" "}
                              · BS. {order.doctorName || "---"}
                            </p>
                          </div>

                          <span className="text-xs font-mono font-medium text-slate-700 shrink-0">
                            {(Number(order.price) || 0).toLocaleString("vi-VN")}
                            đ
                          </span>
                        </div>

                        {/* Khối kết quả chi tiết */}
                        {isCompleted ? (
                          <div
                            className={`p-4 rounded-lg border text-sm space-y-1.5 ${
                              order.isAbnormal
                                ? "bg-red-50/50 border-red-200/80"
                                : "bg-emerald-50/40 border-emerald-200/70"
                            }`}
                          >
                            <p className="text-slate-900">
                              <span className="font-semibold">Kết quả:</span>{" "}
                              <span className="font-mono">{order.result}</span>
                            </p>

                            {order.normalRange && (
                              <p className="text-xs text-slate-500">
                                Khoảng tham chiếu bình thường:{" "}
                                {order.normalRange}
                              </p>
                            )}

                            {order.conclusion && (
                              <p className="text-slate-800 pt-1">
                                <span className="font-semibold">
                                  Kết luận chuyên môn:
                                </span>{" "}
                                {order.conclusion}
                              </p>
                            )}

                            <p className="text-xs text-slate-500 pt-1.5 border-t border-slate-200/60">
                              Kỹ thuật viên: {order.technicianName || "---"}
                              {order.completedAt
                                ? ` · Trả lúc ${new Date(order.completedAt).toLocaleString("vi-VN")}`
                                : ""}
                            </p>
                          </div>
                        ) : (
                          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70 text-xs text-slate-500">
                            Phòng Cận lâm sàng đang xử lý phiếu chỉ định. Kết
                            quả sẽ tự động hiển thị tại đây ngay khi hoàn tất.
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
            {activeTab === "inpatient" && (
              <div className="space-y-4">
                {admissions.length === 0 ? (
                  <div className="bg-white rounded-xl p-12 text-center border border-slate-200/80 shadow-sm text-sm text-slate-500">
                    Bạn chưa có hồ sơ giường lưu & theo dõi nào.
                  </div>
                ) : (
                  admissions.map((adm) => {
                    const isActive = adm.status === "Active";
                    return (
                      <div
                        key={adm.id}
                        className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm space-y-4"
                      >
                        {/* Header hồ sơ  giường lưu & theo dõi */}
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-[15px] font-semibold text-slate-900">
                                {adm.departmentName} · Giường {adm.bedCode} (
                                {adm.room})
                              </h3>
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium border ${
                                  isActive
                                    ? "bg-blue-50 text-blue-700 border-blue-200/70"
                                    : "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                                }`}
                              >
                                {isActive ? "Đang điều trị" : "Đã xuất viện"}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">
                              Mã hồ sơ:{" "}
                              <span className="font-mono">{adm.id}</span> · BS.{" "}
                              {adm.doctorName || "---"} · Tiếp nhận:{" "}
                              {new Date(adm.admittedAt).toLocaleString("vi-VN")}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="text-xs text-slate-500">
                              {Number(adm.dailyPrice || 0).toLocaleString(
                                "vi-VN",
                              )}
                              đ/ngày
                            </p>
                            {!isActive && (
                              <p className="text-sm font-mono font-semibold text-teal-700">
                                {adm.daysStayed} ngày ·{" "}
                                {Number(adm.totalBedFee || 0).toLocaleString(
                                  "vi-VN",
                                )}
                                đ
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Chẩn đoán & tóm tắt kết thúc */}
                        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/70 text-xs space-y-1.5">
                          <p className="text-slate-800">
                            <span className="font-semibold">Chẩn đoán:</span>{" "}
                            {adm.diagnosis}
                          </p>
                          {adm.admissionNote && (
                            <p className="text-slate-600">
                              <span className="font-semibold">
                                Y lệnh / Ghi chú:
                              </span>{" "}
                              {adm.admissionNote}
                            </p>
                          )}
                          {!isActive && adm.dischargeSummary && (
                            <p className="text-emerald-800 pt-1.5 border-t border-slate-200/70">
                              <span className="font-semibold">
                                Tóm tắt kết thúc:
                              </span>{" "}
                              {adm.dischargeSummary}
                            </p>
                          )}
                        </div>

                        {/* Nhật ký sinh hiệu */}
                        <div className="space-y-2">
                          <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                            <HeartPulse className="w-3.5 h-3.5 text-teal-600" />
                            <span>
                              Nhật ký sinh hiệu ({adm.vitalsLogs?.length || 0})
                            </span>
                          </h4>

                          {!adm.vitalsLogs || adm.vitalsLogs.length === 0 ? (
                            <p className="text-xs text-slate-400 italic">
                              Chưa có bản ghi sinh hiệu nào.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {adm.vitalsLogs.map((log) => (
                                <div
                                  key={log.id}
                                  className="p-3 rounded-lg border border-slate-200/70 bg-white text-xs space-y-1"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-3 font-mono font-medium text-slate-800">
                                      <span>HA: {log.bloodPressure}</span>
                                      {log.heartRate && (
                                        <span className="inline-flex items-center gap-1">
                                          <HeartPulse className="w-3 h-3 text-red-500" />
                                          {log.heartRate} l/p
                                        </span>
                                      )}
                                      {log.temperature && (
                                        <span className="inline-flex items-center gap-1">
                                          <Thermometer className="w-3 h-3 text-amber-500" />
                                          {log.temperature}°C
                                        </span>
                                      )}
                                      {log.spo2 && (
                                        <span className="inline-flex items-center gap-1">
                                          <Wind className="w-3 h-3 text-sky-500" />
                                          SpO2: {log.spo2}%
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-[11px] text-slate-400">
                                      {new Date(log.recordedAt).toLocaleString(
                                        "vi-VN",
                                      )}
                                    </span>
                                  </div>
                                  {log.note && (
                                    <p className="text-slate-600">{log.note}</p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* MODAL CHI TIẾT CA KHÁM & ĐƠN THUỐC */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Chi tiết ca khám #{selectedApp.id}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  BS. {selectedApp.doctorName} · {selectedApp.time} ngày{" "}
                  {formatDate(selectedApp.date)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer focus:outline-none"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto text-sm">
              {/* Sinh hiệu nếu đã đo */}
              {selectedApp.vitals && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">
                    Chỉ số sinh hiệu khi tiếp đón
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <HeartPulse className="w-3.5 h-3.5 text-rose-500" />{" "}
                        Huyết áp
                      </span>
                      <p className="font-semibold text-slate-900 mt-0.5 font-mono">
                        {selectedApp.vitals.bloodPressure || "--"}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Thermometer className="w-3.5 h-3.5 text-amber-500" />{" "}
                        Nhiệt độ
                      </span>
                      <p className="font-semibold text-slate-900 mt-0.5 font-mono">
                        {selectedApp.vitals.temperature
                          ? `${selectedApp.vitals.temperature}°C`
                          : "--"}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Activity className="w-3.5 h-3.5 text-teal-600" /> Nhịp
                        tim
                      </span>
                      <p className="font-semibold text-slate-900 mt-0.5 font-mono">
                        {selectedApp.vitals.heartRate
                          ? `${selectedApp.vitals.heartRate} l/p`
                          : "--"}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Scale className="w-3.5 h-3.5 text-blue-500" /> Cân nặng
                      </span>
                      <p className="font-semibold text-slate-900 mt-0.5 font-mono">
                        {selectedApp.vitals.weight
                          ? `${selectedApp.vitals.weight} kg`
                          : "--"}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Lý do & Kết luận bác sĩ */}
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 space-y-2">
                <div>
                  <span className="text-xs text-slate-500">Lý do khám:</span>
                  <p className="text-slate-800 font-medium">
                    {selectedApp.reason || "Khám tổng quát"}
                  </p>
                </div>
                {selectedApp.notes && (
                  <div className="pt-2 border-t border-slate-200/70">
                    <span className="text-xs text-slate-500">
                      Chẩn đoán & Lời dặn của bác sĩ:
                    </span>
                    <p className="text-slate-900 mt-0.5">{selectedApp.notes}</p>
                  </div>
                )}
              </div>

              {/* Đơn thuốc */}
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1.5">
                  <Pill className="w-3.5 h-3.5 text-teal-600" /> Đơn thuốc được
                  kê
                </p>
                {selectedApp.prescription?.length > 0 ? (
                  <div className="border border-slate-200/80 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-100 text-slate-500">
                        <tr>
                          <th className="py-2.5 px-3">Tên thuốc</th>
                          <th className="py-2.5 px-3 text-center">SL</th>
                          <th className="py-2.5 px-3">Cách dùng</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedApp.prescription.map((med, i) => (
                          <tr key={i}>
                            <td className="py-2.5 px-3 font-medium text-slate-900">
                              {med.medicineName}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono text-slate-700">
                              {med.quantity} {med.unit || ""}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              {med.dosage}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 p-3 rounded-lg bg-slate-50 border border-dashed border-slate-200 text-center">
                    Chưa có đơn thuốc cho ca khám này.
                  </p>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium cursor-pointer focus:outline-none"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT BIÊN LAI VIỆN PHÍ */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Biên lai viện phí #{selectedInvoice.id}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {new Date(selectedInvoice.createdAt).toLocaleString("vi-VN")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer focus:outline-none"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Phí khám lâm sàng</span>
                <span className="font-mono text-slate-900">
                  {formatCurrency(selectedInvoice.consultationFee)}
                </span>
              </div>
              {selectedInvoice.labFee > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Dịch vụ Cận lâm sàng</span>
                  <span className="font-mono text-slate-900">
                    {formatCurrency(selectedInvoice.labFee)}
                  </span>
                </div>
              )}
              {selectedInvoice.bedFee > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Tiền giường nội trú</span>
                  <span className="font-mono text-slate-900">
                    {formatCurrency(selectedInvoice.bedFee)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Tiền thuốc kê đơn</span>
                <span className="font-mono text-slate-900">
                  {formatCurrency(selectedInvoice.medicineFee)}
                </span>
              </div>

              {selectedInvoice.bhytDiscount > 0 && (
                <div className="flex justify-between text-teal-700 pt-2 border-t border-slate-100">
                  <span>BHYT đồng chi trả ({selectedInvoice.bhytRate}%)</span>
                  <span className="font-mono font-medium">
                    -{formatCurrency(selectedInvoice.bhytDiscount)}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center pt-3 border-t border-slate-200 font-semibold text-base text-slate-900">
                <span>Tổng thực thanh toán</span>
                <span className="font-mono text-teal-700">
                  {formatCurrency(selectedInvoice.totalAmount)}
                </span>
              </div>

              <div className="pt-3 text-xs text-slate-500 flex justify-between">
                <span>Hình thức: {selectedInvoice.paymentMethod}</span>
                <span>Thu ngân: {selectedInvoice.cashierName}</span>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium cursor-pointer focus:outline-none"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN HỦY LỊCH */}
      <ConfirmModal
        isOpen={Boolean(cancelAppId)}
        title="Xác nhận hủy lịch hẹn"
        message="Bạn có chắc chắn muốn hủy lịch hẹn khám này? Bạn có thể đặt lại lịch khác bất cứ lúc nào."
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelAppId(null)}
        onClose={() => setCancelAppId(null)}
      />
    </div>
  );
}
