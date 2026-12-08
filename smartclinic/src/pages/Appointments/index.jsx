import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  CalendarPlus,
  Search,
  Calendar,
  Clock,
  Stethoscope,
  CheckCircle2,
  XCircle,
  Edit3,
  Trash2,
  RotateCcw,
  FileText,
  Check,
  ChevronLeft,
  ChevronRight,
  User,
  Plus,
  X,
  Activity,
  Pill,
  FlaskConical,
  AlertTriangle,
  BedDouble,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import ConfirmModal from "../../components/common/ConfirmModal";

const FALLBACK_MEDICINES = [
  {
    id: "MED_001",
    name: "Paracetamol 500mg",
    unit: "Viên",
    price: 2000,
    category: "Giảm đau, hạ sốt",
  },
  {
    id: "MED_002",
    name: "Amoxicillin 500mg",
    unit: "Viên",
    price: 3500,
    category: "Kháng sinh",
  },
  {
    id: "MED_003",
    name: "Loratadin 10mg",
    unit: "Viên",
    price: 1500,
    category: "Kháng histamin (Dị ứng)",
  },
  {
    id: "MED_004",
    name: "Omeprazol 20mg",
    unit: "Viên",
    price: 4000,
    category: "Dạ dày",
  },
  {
    id: "MED_005",
    name: "Oresol 245",
    unit: "Gói",
    price: 5000,
    category: "Bù nước và điện giải",
  },
  {
    id: "MED_006",
    name: "Vitamin C 500mg",
    unit: "Viên",
    price: 1500,
    category: "Tăng đề kháng",
  },
  {
    id: "MED_007",
    name: "Cefuroxim 500mg",
    unit: "Viên",
    price: 8000,
    category: "Kháng sinh",
  },
];

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // State bộ lọc
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  // State Modal xóa & Modal chi tiết
  const [deleteId, setDeleteId] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  const userStr = localStorage.getItem("user");
  const currentUser = userStr ? JSON.parse(userStr) : null;
  const role = currentUser?.role || "Receptionist";

  // State Tab & Kê đơn trong Modal
  const [activeModalTab, setActiveModalTab] = useState("info");
  const [medicinesList, setMedicinesList] = useState(FALLBACK_MEDICINES);
  const [prescriptionItems, setPrescriptionItems] = useState([]);
  const [doctorNotes, setDoctorNotes] = useState("");
  const [medForm, setMedForm] = useState({
    medicineId: "",
    quantity: 1,
    dosage: "",
  });
  const [editingMedIndex, setEditingMedIndex] = useState(-1);
  const [isSavingPrescription, setIsSavingPrescription] = useState(false);

  // State Tab Cận lâm sàng (Lab Orders)
  const [labServices, setLabServices] = useState([]);
  const [labOrders, setLabOrders] = useState([]);
  const [isLoadingLabs, setIsLoadingLabs] = useState(false);
  const [labForm, setLabForm] = useState({ serviceId: "", note: "" });
  const [isCreatingLab, setIsCreatingLab] = useState(false);

  // State Tab Giường lưu (Tiếp nhận từ ca khám)
  const [departments, setDepartments] = useState([]);
  const [availableBeds, setAvailableBeds] = useState([]);
  const [linkedAdmission, setLinkedAdmission] = useState(null);
  const [admitForm, setAdmitForm] = useState({
    bedId: "",
    diagnosis: "",
    note: "",
  });
  const [isAdmitting, setIsAdmitting] = useState(false);

  // Xử lý dải lịch tuần
  const getMonday = (d) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.setDate(diff));
  };

  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()));

  const toLocalISO = (d) => {
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().split("T")[0];
  };

  const todayISO = toLocalISO(new Date());

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    const iso = toLocalISO(d);
    const dayLabels = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    return {
      iso,
      dayLabel: dayLabels[d.getDay()],
      dayNumber: d.getDate(),
      monthNumber: d.getMonth() + 1,
      isToday: iso === todayISO,
      hasAppt: appointments.some((a) => a.date === iso),
    };
  });

  const shiftWeek = (days) => {
    const next = new Date(weekStart);
    next.setDate(weekStart.getDate() + days);
    setWeekStart(next);
  };

  const fetchAppointments = async (showToast = false) => {
    setIsLoading(true);
    try {
      const response = await api.get("/appointments");
      const sorted = (response.data || []).sort(
        (a, b) =>
          new Date(`${b.date}T${b.time || "00:00"}`) -
          new Date(`${a.date}T${a.time || "00:00"}`),
      );
      setAppointments(sorted);
      if (showToast) toast.success("Đã làm mới danh sách lịch hẹn!");
    } catch (error) {
      console.error("Lỗi tải lịch hẹn:", error);
      toast.error("Không thể tải danh sách lịch hẹn!");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAppointmentLabs = async (appointmentId) => {
    setIsLoadingLabs(true);
    try {
      const res = await api.get(`/labs?appointmentId=${appointmentId}`);
      setLabOrders(res.data || []);
    } catch (err) {
      console.error("Lỗi tải phiếu cận lâm sàng:", err);
      setLabOrders([]);
    } finally {
      setIsLoadingLabs(false);
    }
  };

  const fetchAvailableBeds = async () => {
    try {
      const res = await api.get("/inpatient/beds");
      setDepartments(res.data?.departments || []);
      setAvailableBeds(
        (res.data?.beds || []).filter((b) => b.status === "Available"),
      );
    } catch (err) {
      console.error("Lỗi tải danh sách giường trống:", err);
    }
  };

  const fetchLinkedAdmission = async (appointmentId) => {
    try {
      const res = await api.get(
        `/inpatient/admissions?appointmentId=${appointmentId}`,
      );
      setLinkedAdmission((res.data || [])[0] || null);
    } catch {
      setLinkedAdmission(null);
    }
  };

  useEffect(() => {
    fetchAvailableBeds();
  }, []);

  useEffect(() => {
    const fetchMedicines = async () => {
      try {
        const res = await api.get("/medicines");
        const list = Array.isArray(res.data)
          ? res.data
          : res.data?.medicines || [];
        if (list.length > 0) {
          setMedicinesList(list);
        }
      } catch {
        // Giữ nguyên FALLBACK_MEDICINES nếu Backend chưa mở route /api/medicines
      }
    };
    fetchMedicines();
  }, []);

  useEffect(() => {
    const fetchLabServices = async () => {
      try {
        const res = await api.get("/labs/services");
        setLabServices(res.data || []);
      } catch (err) {
        console.error("Lỗi tải danh mục cận lâm sàng:", err);
      }
    };
    fetchLabServices();
  }, []);

  useEffect(() => {
    if (selectedAppointment) {
      setPrescriptionItems(selectedAppointment.prescription || []);
      setDoctorNotes(selectedAppointment.notes || "");
      setActiveModalTab("info");
      setMedForm({ medicineId: "", quantity: 1, dosage: "" });
      setEditingMedIndex(-1);
      setLabForm({ serviceId: "", note: "" });
      fetchAppointmentLabs(selectedAppointment.id);
      setAdmitForm({
        bedId: "",
        diagnosis:
          selectedAppointment.notes || selectedAppointment.reason || "",
        note: "",
      });
      fetchLinkedAdmission(selectedAppointment.id);
    }
  }, [selectedAppointment]);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleAddOrUpdateMed = () => {
    if (!medForm.medicineId) {
      toast.error("Vui lòng chọn loại thuốc!");
      return;
    }
    const addQty = Number(medForm.quantity);
    if (!addQty || addQty <= 0) {
      toast.error("Số lượng thuốc phải lớn hơn 0!");
      return;
    }
    if (!medForm.dosage.trim()) {
      toast.error("Vui lòng nhập liều dùng / cách dùng!");
      return;
    }

    const foundMed = medicinesList.find(
      (m) => String(m.id) === String(medForm.medicineId),
    );
    if (!foundMed) return;

    const availableStock =
      foundMed.stock !== undefined ? Number(foundMed.stock) : Infinity;

    if (availableStock <= 0) {
      toast.error(`Thuốc "${foundMed.name}" hiện đã hết hàng trong kho!`);
      return;
    }

    const otherRowsQty = prescriptionItems.reduce((sum, item, idx) => {
      if (idx === editingMedIndex) return sum;
      return String(item.medicineId) === String(foundMed.id)
        ? sum + (Number(item.quantity) || 0)
        : sum;
    }, 0);

    if (otherRowsQty + addQty > availableStock) {
      toast.error(
        `Thuốc "${foundMed.name}" chỉ còn tồn ${availableStock} ${foundMed.unit || "Viên"}${
          otherRowsQty > 0 ? ` (đã kê ${otherRowsQty})` : ""
        }!`,
      );
      return;
    }

    const newMedItem = {
      medicineId: foundMed.id,
      medicineName: foundMed.name,
      unit: foundMed.unit || "Viên",
      price: foundMed.price || 0,
      quantity: addQty,
      dosage: medForm.dosage.trim(),
    };

    const updatedList = [...prescriptionItems];

    if (editingMedIndex >= 0) {
      updatedList[editingMedIndex] = newMedItem;
      toast.success("Đã cập nhật thông tin thuốc!");
      setEditingMedIndex(-1);
    } else {
      const existingIdx = updatedList.findIndex(
        (item) => String(item.medicineId) === String(newMedItem.medicineId),
      );
      if (existingIdx >= 0) {
        updatedList[existingIdx].quantity += newMedItem.quantity;
        updatedList[existingIdx].dosage = newMedItem.dosage;
        toast.success("Thuốc đã có trong đơn, đã cộng dồn số lượng!");
      } else {
        updatedList.push(newMedItem);
        toast.success("Đã thêm thuốc vào đơn!");
      }
    }

    setPrescriptionItems(updatedList);
    setMedForm({ medicineId: "", quantity: 1, dosage: "" });
  };

  const handleEditMedRow = (index) => {
    const item = prescriptionItems[index];
    setMedForm({
      medicineId: item.medicineId,
      quantity: item.quantity,
      dosage: item.dosage,
    });
    setEditingMedIndex(index);
  };

  const handleRemoveMedRow = (index) => {
    const updatedList = prescriptionItems.filter((_, i) => i !== index);
    setPrescriptionItems(updatedList);
    if (editingMedIndex === index) {
      setEditingMedIndex(-1);
      setMedForm({ medicineId: "", quantity: 1, dosage: "" });
    }
  };

  const handleSavePrescriptionToDB = async (markAsCompleted = false) => {
    if (!selectedAppointment) return;
    setIsSavingPrescription(true);

    try {
      const updatedPayload = {
        ...selectedAppointment,
        notes: doctorNotes,
        prescription: prescriptionItems,
        status: markAsCompleted ? "Completed" : selectedAppointment.status,
      };

      await api.put(`/appointments/${selectedAppointment.id}`, updatedPayload);

      toast.success(
        markAsCompleted
          ? "Đã hoàn tất ca khám và xuất đơn thuốc!"
          : "Đã lưu cập nhật đơn thuốc!",
      );

      setSelectedAppointment(updatedPayload);
      fetchAppointments();
    } catch (error) {
      console.error("Lỗi lưu đơn thuốc:", error);
      toast.error(error.response?.data?.message || "Không thể lưu đơn thuốc!");
    } finally {
      setIsSavingPrescription(false);
    }
  };

  const handleCreateLabOrder = async (e) => {
    e.preventDefault();
    if (!selectedAppointment) return;
    if (!labForm.serviceId) {
      toast.error("Vui lòng chọn dịch vụ cận lâm sàng!");
      return;
    }

    setIsCreatingLab(true);
    try {
      const res = await api.post("/labs", {
        appointmentId: selectedAppointment.id,
        serviceId: labForm.serviceId,
        note: labForm.note.trim(),
      });
      setLabOrders((prev) => [res.data, ...prev]);
      setLabForm({ serviceId: "", note: "" });
      toast.success("Đã gửi phiếu chỉ định sang phòng Cận lâm sàng!");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không thể tạo phiếu chỉ định!",
      );
    } finally {
      setIsCreatingLab(false);
    }
  };

  const handleDeleteLabOrder = async (labId) => {
    try {
      await api.delete(`/labs/${labId}`);
      setLabOrders((prev) => prev.filter((item) => item.id !== labId));
      toast.success("Đã hủy phiếu chỉ định!");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không thể xóa phiếu chỉ định này!",
      );
    }
  };

  const handleAdmitFromAppointment = async (e) => {
    e.preventDefault();
    if (!selectedAppointment) return;
    if (!admitForm.bedId || !admitForm.diagnosis.trim()) {
      toast.error("Vui lòng chọn giường trống và nhập chẩn đoán lưu bệnh!");
      return;
    }

    setIsAdmitting(true);
    try {
      const res = await api.post("/inpatient/admit", {
        patientId: selectedAppointment.patientId,
        bedId: admitForm.bedId,
        appointmentId: selectedAppointment.id,
        doctorName: selectedAppointment.doctorName || currentUser?.fullName,
        diagnosis: admitForm.diagnosis.trim(),
        note: admitForm.note.trim(),
      });
      setLinkedAdmission(res.data);
      toast.success(`Đã chỉ định vào giường ${res.data.bedCode}!`);
      fetchAvailableBeds();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Không thể chỉ định lưu bệnh theo dõi!",
      );
    } finally {
      setIsAdmitting(false);
    }
  };

  const handleQuickStatusChange = async (appointment, newStatus) => {
    try {
      const updatedData = { ...appointment, status: newStatus };
      await api.put(`/appointments/${appointment.id}`, updatedData);

      setAppointments((prev) =>
        prev.map((item) =>
          item.id === appointment.id ? { ...item, status: newStatus } : item,
        ),
      );

      const statusText = {
        Confirmed: "Đã xác nhận lịch hẹn!",
        Completed: "Đã hoàn thành ca khám!",
        Cancelled: "Đã hủy lịch hẹn!",
      };
      toast.success(statusText[newStatus] || "Đã cập nhật trạng thái!");
    } catch (error) {
      console.error("Lỗi cập nhật trạng thái:", error);
      toast.error("Không thể cập nhật trạng thái lịch hẹn!");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/appointments/${deleteId}`);
      setAppointments((prev) => prev.filter((item) => item.id !== deleteId));
      toast.success("Đã xóa lịch hẹn thành công!");
    } catch (error) {
      console.error("Lỗi khi xóa lịch hẹn:", error);
      toast.error("Không thể xóa lịch hẹn này!");
    } finally {
      setDeleteId(null);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "---";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  };

  const renderStatusBadge = (status) => {
    const map = {
      Scheduled: {
        label: "Chờ xác nhận",
        classes: "bg-blue-50 text-blue-700 border-blue-200/70",
        dot: "bg-blue-500",
      },
      Confirmed: {
        label: "Đã xác nhận",
        classes: "bg-amber-50 text-amber-700 border-amber-200/70",
        dot: "bg-amber-500",
      },
      Completed: {
        label: "Hoàn thành",
        classes: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
        dot: "bg-emerald-500",
      },
      Cancelled: {
        label: "Đã hủy",
        classes: "bg-red-50 text-red-700 border-red-200/70",
        dot: "bg-red-500",
      },
    };
    const curr = map[status] || {
      label: status,
      classes: "bg-slate-100 text-slate-700 border-slate-200",
      dot: "bg-slate-400",
    };

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${curr.classes}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${curr.dot}`}></span>
        {curr.label}
      </span>
    );
  };

  const statusCounts = {
    All: appointments.length,
    Scheduled: appointments.filter((a) => a.status === "Scheduled").length,
    Confirmed: appointments.filter((a) => a.status === "Confirmed").length,
    Completed: appointments.filter((a) => a.status === "Completed").length,
    Cancelled: appointments.filter((a) => a.status === "Cancelled").length,
  };

  const statusTabs = [
    { key: "All", label: "Tất cả", count: statusCounts.All },
    { key: "Scheduled", label: "Chờ xác nhận", count: statusCounts.Scheduled },
    { key: "Confirmed", label: "Đã xác nhận", count: statusCounts.Confirmed },
    { key: "Completed", label: "Hoàn thành", count: statusCounts.Completed },
    { key: "Cancelled", label: "Đã hủy", count: statusCounts.Cancelled },
  ];

  const filteredAppointments = appointments.filter((app) => {
    const matchesStatus = statusFilter === "All" || app.status === statusFilter;
    const matchesDate = !dateFilter || app.date === dateFilter;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      (app.patientName || "").toLowerCase().includes(q) ||
      (app.doctorName || "").toLowerCase().includes(q) ||
      String(app.id || "")
        .toLowerCase()
        .includes(q) ||
      (app.reason || app.notes || "").toLowerCase().includes(q);

    return matchesStatus && matchesDate && matchesSearch;
  });

  const setTodayFilter = () => {
    const now = new Date();
    setWeekStart(getMonday(now));
    setDateFilter(toLocalISO(now));
  };

  if (isLoading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Đang tải bảng điều phối lịch hẹn khám...
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {/* 1. KHỐI ĐIỀU KHIỂN GỌN 2 TẦNG */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          {/* Tầng 1: Bộ lọc trạng thái + Tìm kiếm + Làm mới + Đặt lịch mới */}
          <div className="p-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {statusTabs.map((tab) => {
                const active = statusFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer focus:outline-none ${
                      active
                        ? "bg-teal-600 text-white shadow-sm"
                        : "bg-slate-50 text-slate-700 border border-slate-200/80 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-xs font-semibold leading-none ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-slate-200/80 text-slate-700"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 flex-1 xl:flex-initial justify-end">
              <div className="relative flex-1 sm:flex-initial sm:w-64 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm bệnh nhân, bác sĩ, mã lịch..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter("All");
                  setSearchTerm("");
                  setDateFilter("");
                  fetchAppointments(true);
                }}
                title="Đặt lại bộ lọc & Làm mới"
                className="p-2 rounded-lg bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200 transition-colors cursor-pointer focus:outline-none"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {(role === "Admin" || role === "Receptionist") && (
                <Link
                  to="/appointments/create"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium shadow-sm transition-colors whitespace-nowrap shrink-0"
                >
                  <CalendarPlus className="w-4 h-4" />
                  <span>Đặt lịch hẹn mới</span>
                </Link>
              )}
            </div>
          </div>

          {/* Tầng 2: Thanh chọn ngày tuần */}
          <div className="px-4 py-2.5 bg-slate-50/50 flex items-center gap-2.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => shiftWeek(-7)}
              className="w-9 h-9 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 flex items-center justify-center shrink-0 transition-colors cursor-pointer focus:outline-none"
              title="Tuần trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="grid grid-cols-7 gap-2 flex-1 min-w-[600px]">
              {weekDays.map((day) => {
                const isSelected = dateFilter === day.iso;
                return (
                  <button
                    key={day.iso}
                    type="button"
                    onClick={() => setDateFilter(isSelected ? "" : day.iso)}
                    className={`py-3.5 px-3 rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer focus:outline-none border ${
                      isSelected
                        ? "bg-teal-50 border-teal-500 text-teal-900 shadow-xs"
                        : "bg-white/70 border-slate-200/60 hover:bg-white hover:border-slate-300 text-slate-700"
                    }`}
                  >
                    <span
                      className={`text-[13px] font-medium ${
                        isSelected
                          ? "text-teal-700 font-semibold"
                          : day.isToday
                            ? "text-teal-700 font-semibold"
                            : "text-slate-500"
                      }`}
                    >
                      {day.dayLabel}
                    </span>
                    <span
                      className={`text-sm font-semibold ${
                        isSelected
                          ? "text-teal-900"
                          : day.isToday
                            ? "text-teal-700"
                            : "text-slate-800"
                      }`}
                    >
                      {day.dayNumber}/{day.monthNumber}
                    </span>
                    {day.hasAppt && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          isSelected ? "bg-teal-600" : "bg-teal-500"
                        }`}
                        title="Có lịch hẹn"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => shiftWeek(7)}
              className="py-4 px-3 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 flex items-center justify-center shrink-0 transition-colors cursor-pointer focus:outline-none"
              title="Tuần kế tiếp"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="h-6 w-px bg-slate-200 mx-0.5 shrink-0" />

            <button
              type="button"
              onClick={setTodayFilter}
              className={`inline-flex items-center gap-1.5 px-3.5 py-3 rounded-lg border text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus:outline-none ${
                dateFilter === todayISO
                  ? "bg-teal-50 text-teal-700 border-teal-300"
                  : "bg-white hover:bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              <Calendar className="w-4 h-6 text-teal-600" />
              <span>Hôm nay</span>
            </button>

            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter("")}
                className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus:outline-none"
              >
                Tất cả ngày
              </button>
            )}
          </div>
        </div>

        {/* 2. DANH SÁCH CA KHÁM */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-600" />
              <span>
                {dateFilter
                  ? `Lịch hẹn ngày ${formatDate(dateFilter)}`
                  : "Danh sách lịch hẹn gần đây"}
              </span>
            </h2>
            <span className="text-[13px] text-slate-600">
              Hiển thị{" "}
              <strong className="text-slate-900">
                {filteredAppointments.length}
              </strong>{" "}
              ca khám
            </span>
          </div>

          {filteredAppointments.length === 0 ? (
            <div className="bg-white rounded-xl p-12 text-center border border-slate-200/80 text-slate-500 text-sm">
              Không tìm thấy lịch hẹn khám nào khớp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredAppointments.map((app) => (
                <div
                  key={app.id}
                  onClick={() => setSelectedAppointment(app)}
                  className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer"
                >
                  {/* CỤM TRÁI */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1 min-w-0">
                    <div className="w-full sm:w-28 py-2 px-3 rounded-lg bg-slate-50 border border-slate-200/70 flex sm:flex-col items-center justify-between sm:justify-center text-center shrink-0">
                      <span className="text-sm font-semibold text-teal-700 font-mono">
                        {app.time || "08:00"}
                      </span>
                      <span className="text-xs font-medium text-slate-600 sm:mt-0.5">
                        {formatDate(app.date)}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-baseline gap-2.5 flex-wrap">
                        <h3 className="text-[15px] font-semibold text-slate-900 truncate">
                          {app.patientName || "Bệnh nhân chưa rõ"}
                        </h3>
                        <span className="text-[13px] font-mono font-medium text-slate-600">
                          #{app.id}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-slate-600">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                          <Stethoscope className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                          <span>BS. {app.doctorName || "Chưa phân công"}</span>
                        </span>

                        {(app.reason || app.notes) && (
                          <span className="inline-flex items-center gap-1.5 text-slate-600 max-w-md truncate">
                            <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <span className="truncate">
                              {app.reason || app.notes}
                            </span>
                          </span>
                        )}

                        {app.prescription?.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium text-teal-700 bg-teal-50 border border-teal-100">
                            <Pill className="w-3 h-3" />
                            <span>{app.prescription.length} thuốc</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* CỤM PHẢI */}
                  <div
                    className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {renderStatusBadge(app.status)}

                    <div className="flex items-center gap-1.5">
                      {app.status === "Scheduled" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickStatusChange(app, "Confirmed")
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200/80 text-xs font-medium transition-colors cursor-pointer focus:outline-none"
                          title="Xác nhận lịch hẹn này"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Xác nhận</span>
                        </button>
                      )}

                      {(app.status === "Scheduled" ||
                        app.status === "Confirmed") && (
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickStatusChange(app, "Completed")
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium transition-colors cursor-pointer focus:outline-none"
                          title="Đánh dấu hoàn thành ca khám"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Hoàn thành</span>
                        </button>
                      )}

                      {(app.status === "Scheduled" ||
                        app.status === "Confirmed") &&
                        (role === "Admin" || role === "Receptionist") && (
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickStatusChange(app, "Cancelled")
                            }
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 transition-colors cursor-pointer focus:outline-none"
                            title="Hủy ca khám"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}

                      {(role === "Admin" || role === "Receptionist") && (
                        <>
                          <Link
                            to={`/appointments/edit/${app.id}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors"
                            title="Chỉnh sửa lịch hẹn"
                          >
                            <Edit3 className="w-4 h-4" />
                          </Link>

                          {role === "Admin" && (
                            <button
                              type="button"
                              onClick={() => setDeleteId(app.id)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 transition-colors cursor-pointer focus:outline-none"
                              title="Xóa lịch hẹn"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MODAL CHI TIẾT LỊCH HẸN, KÊ ĐƠN & CẬN LÂM SÀNG (REACT PORTAL) */}
      {selectedAppointment &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
            onClick={() => setSelectedAppointment(null)}
          >
            <div
              className={`bg-white rounded-xl shadow-xl border border-slate-200 w-full ${
                activeModalTab === "info" ? "max-w-lg" : "max-w-2xl"
              } overflow-hidden flex flex-col max-h-[90vh] transition-all`}
              định
              lưu
              bệnh
              theo
              dõ
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header Modal */}
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Chi tiết ca khám #{selectedAppointment.id}
                  </h2>
                  <p className="text-[13px] text-slate-600 mt-0.5">
                    {selectedAppointment.patientName} ·{" "}
                    {selectedAppointment.time} (
                    {formatDate(selectedAppointment.date)})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAppointment(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Thanh chuyển Tab */}
              <div className="flex border-b border-slate-100 bg-slate-50/70 px-6 shrink-0 gap-4 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setActiveModalTab("info")}
                  className={`flex items-center gap-2 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-colors cursor-pointer focus:outline-none ${
                    activeModalTab === "info"
                      ? "border-teal-600 text-teal-700"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Thông tin ca khám</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModalTab("prescription")}
                  className={`flex items-center gap-2 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-colors cursor-pointer focus:outline-none ${
                    activeModalTab === "prescription"
                      ? "border-teal-600 text-teal-700"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Pill className="w-3.5 h-3.5" />
                  <span>Đơn thuốc & Lâm sàng</span>
                  {prescriptionItems.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-100 text-xs font-semibold leading-none">
                      {prescriptionItems.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModalTab("labs")}
                  className={`flex items-center gap-2 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-colors cursor-pointer focus:outline-none ${
                    activeModalTab === "labs"
                      ? "border-teal-600 text-teal-700"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>Cận lâm sàng</span>
                  {labOrders.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-semibold leading-none">
                      {labOrders.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModalTab("inpatient")}
                  className={`flex items-center gap-2 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-colors cursor-pointer focus:outline-none ${
                    activeModalTab === "inpatient"
                      ? "border-teal-600 text-teal-700"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <BedDouble className="w-3.5 h-3.5" />
                  <span>Giường lưu</span>
                  {linkedAdmission && (
                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100 text-xs font-semibold leading-none">
                      {linkedAdmission.bedCode}
                    </span>
                  )}
                </button>
              </div>

              {/* Nội dung từng Tab */}
              <div className="p-6 overflow-y-auto">
                {activeModalTab === "info" ? (
                  <div className="space-y-5">
                    {/* Bệnh nhân */}
                    <div className="flex items-center justify-between gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200/70">
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold text-slate-900 truncate">
                          {selectedAppointment.patientName ||
                            "Bệnh nhân chưa rõ"}
                        </h3>
                        <p className="text-[13px] text-slate-600 mt-0.5">
                          Mã BN:{" "}
                          <span className="font-mono">
                            {selectedAppointment.patientId || "---"}
                          </span>{" "}
                          · Giới tính:{" "}
                          {selectedAppointment.patientGender ||
                            selectedAppointment.gender ||
                            "Chưa cập nhật"}
                        </p>
                      </div>
                      {renderStatusBadge(selectedAppointment.status)}
                    </div>

                    {/* Thông tin chi tiết dạng lưới */}
                    <div className="grid grid-cols-2 gap-3 text-[13px]">
                      <div className="p-3 rounded-lg border border-slate-200/80">
                        <span className="text-xs text-slate-500 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" /> Ngày khám
                        </span>
                        <span className="font-medium text-slate-900 mt-1 block">
                          {formatDate(selectedAppointment.date)}
                        </span>
                      </div>
                      <div className="p-3 rounded-lg border border-slate-200/80">
                        <span className="text-xs text-slate-500 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" /> Khung giờ
                        </span>
                        <span className="font-medium text-slate-900 mt-1 block font-mono">
                          {selectedAppointment.time || "---"}
                        </span>
                      </div>
                      <div className="p-3 rounded-lg border border-slate-200/80 col-span-2">
                        <span className="text-xs text-slate-500 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5" /> Bác sĩ phụ trách
                        </span>
                        <span className="font-medium text-slate-900 mt-1 block">
                          {selectedAppointment.doctorName || "Chưa phân công"}
                        </span>
                      </div>
                      <div className="p-3 rounded-lg border border-slate-200/80 col-span-2">
                        <span className="text-xs text-slate-500 flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5" /> Lý do khám / Ghi
                          chú
                        </span>
                        <span className="text-slate-700 mt-1 block leading-relaxed">
                          {selectedAppointment.reason ||
                            selectedAppointment.notes ||
                            "Khám tổng quát"}
                        </span>
                      </div>
                    </div>

                    {/* Hành động chân tab Info */}
                    <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {(role === "Admin" || role === "Receptionist") && (
                          <Link
                            to={`/appointments/edit/${selectedAppointment.id}`}
                            className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium transition-colors"
                          >
                            Chỉnh sửa lịch
                          </Link>
                        )}
                        {role === "Admin" && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAppointment(null);
                              setDeleteId(selectedAppointment.id);
                            }}
                            className="px-3.5 py-2 rounded-lg bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs font-medium transition-colors cursor-pointer focus:outline-none"
                          >
                            Xóa lịch hẹn
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {(role === "Admin" || role === "Doctor") && (
                          <button
                            type="button"
                            onClick={() => setActiveModalTab("labs")}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 text-xs font-medium transition-colors cursor-pointer focus:outline-none"
                          >
                            <FlaskConical className="w-3.5 h-3.5" />
                            <span>Chỉ định CLS</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setActiveModalTab("prescription")}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium shadow-sm transition-colors cursor-pointer focus:outline-none"
                        >
                          <Pill className="w-3.5 h-3.5" />
                          <span>Kê đơn thuốc</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : activeModalTab === "prescription" ? (
                  /* TAB 2: KÊ ĐƠN THUỐC & LÂM SÀNG */
                  <div className="space-y-5">
                    {selectedAppointment.status !== "Cancelled" && (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3.5">
                        <div className="flex items-center justify-between">
                          <h4 className="text-[13px] font-semibold text-slate-800 flex items-center gap-1.5">
                            <Pill className="w-3.5 h-3.5 text-teal-600" />
                            <span>
                              {editingMedIndex >= 0
                                ? "Chỉnh sửa thuốc trong đơn"
                                : "Kê thêm thuốc vào đơn"}
                            </span>
                          </h4>
                          {editingMedIndex >= 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMedIndex(-1);
                                setMedForm({
                                  medicineId: "",
                                  quantity: 1,
                                  dosage: "",
                                });
                              }}
                              className="text-xs text-red-600 hover:underline font-medium cursor-pointer focus:outline-none"
                            >
                              Hủy sửa
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                          <div className="sm:col-span-5">
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Tên thuốc / Hoạt chất *
                            </label>
                            <select
                              value={medForm.medicineId}
                              onChange={(e) =>
                                setMedForm({
                                  ...medForm,
                                  medicineId: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                            >
                              <option value="">-- Chọn thuốc --</option>
                              {medicinesList.map((med) => {
                                const hasStockInfo = med.stock !== undefined;
                                const outOfStock =
                                  hasStockInfo && Number(med.stock) <= 0;
                                const lowStock =
                                  hasStockInfo &&
                                  !outOfStock &&
                                  Number(med.stock) <=
                                    (Number(med.minStock) || 0);

                                return (
                                  <option
                                    key={med.id}
                                    value={med.id}
                                    disabled={outOfStock}
                                  >
                                    {med.name} (
                                    {med.price?.toLocaleString("vi-VN")}đ/
                                    {med.unit})
                                    {hasStockInfo
                                      ? outOfStock
                                        ? " — HẾT HÀNG"
                                        : ` — Tồn: ${med.stock}${lowStock ? " (Sắp hết)" : ""}`
                                      : ""}
                                  </option>
                                );
                              })}
                            </select>
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Số lượng *
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={medForm.quantity}
                              onChange={(e) =>
                                setMedForm({
                                  ...medForm,
                                  quantity: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm font-medium text-center text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                            />
                          </div>

                          <div className="sm:col-span-5">
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Liều dùng & Cách uống *
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={medForm.dosage}
                                onChange={(e) =>
                                  setMedForm({
                                    ...medForm,
                                    dosage: e.target.value,
                                  })
                                }
                                placeholder="VD: Sáng 1v, tối 1v sau ăn"
                                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                              />
                              <button
                                type="button"
                                onClick={handleAddOrUpdateMed}
                                className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium transition-colors cursor-pointer focus:outline-none"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>
                                  {editingMedIndex >= 0 ? "Lưu" : "Thêm"}
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Bảng thuốc đã kê */}
                    <div>
                      <h4 className="text-[13px] font-semibold text-slate-700 mb-2.5">
                        Danh mục thuốc đã chỉ định ({prescriptionItems.length})
                      </h4>

                      {prescriptionItems.length === 0 ? (
                        <div className="py-8 text-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 text-slate-500 text-[13px]">
                          Chưa có loại thuốc nào được kê cho ca khám này.
                        </div>
                      ) : (
                        <div className="border border-slate-200 rounded-lg overflow-hidden">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                                <th className="py-2.5 px-3.5 w-10">#</th>
                                <th className="py-2.5 px-3.5">Tên thuốc</th>
                                <th className="py-2.5 px-3.5 text-center">
                                  Số lượng
                                </th>
                                <th className="py-2.5 px-3.5">Hướng dẫn</th>
                                <th className="py-2.5 px-3.5 text-right">
                                  Thao tác
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-sm">
                              {prescriptionItems.map((item, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/70">
                                  <td className="py-2.5 px-3.5 text-xs font-medium text-slate-500">
                                    {idx + 1}
                                  </td>
                                  <td className="py-2.5 px-3.5 font-medium text-slate-900">
                                    {item.medicineName}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-center">
                                    <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 font-medium text-xs border border-teal-100">
                                      {item.quantity} {item.unit || "Viên"}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3.5 text-[13px] text-slate-700">
                                    {item.dosage}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-right">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleEditMedRow(idx)}
                                        className="p-1.5 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-teal-50 transition-colors cursor-pointer focus:outline-none"
                                        title="Sửa liều lượng"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveMedRow(idx)}
                                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer focus:outline-none"
                                        title="Xóa khỏi đơn"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Ghi chú lâm sàng */}
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Lời dặn của bác sĩ / Chẩn đoán lâm sàng
                      </label>
                      <textarea
                        rows="2"
                        value={doctorNotes}
                        onChange={(e) => setDoctorNotes(e.target.value)}
                        placeholder="Nhập kết luận chẩn đoán, lời dặn ăn uống, ngày tái khám..."
                        className="w-full p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                      />
                    </div>

                    {/* Nút lưu đơn */}
                    {selectedAppointment.status !== "Cancelled" && (
                      <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
                        <button
                          type="button"
                          disabled={isSavingPrescription}
                          onClick={() => handleSavePrescriptionToDB(false)}
                          className="px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 focus:outline-none"
                        >
                          Lưu nháp đơn thuốc
                        </button>

                        <button
                          type="button"
                          disabled={isSavingPrescription}
                          onClick={() => handleSavePrescriptionToDB(true)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium shadow-sm transition-colors cursor-pointer disabled:opacity-50 focus:outline-none"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Lưu đơn & Hoàn thành ca khám</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : activeModalTab === "labs" ? (
                  /* TAB 3: CHỈ ĐỊNH & KẾT QUẢ CẬN LÂM SÀNG */
                  <div className="space-y-5">
                    {(role === "Admin" || role === "Doctor") &&
                      selectedAppointment.status !== "Cancelled" && (
                        <form
                          onSubmit={handleCreateLabOrder}
                          className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3"
                        >
                          <h4 className="text-[13px] font-semibold text-slate-800 flex items-center gap-1.5">
                            <FlaskConical className="w-3.5 h-3.5 text-teal-600" />
                            <span>
                              Tạo phiếu chỉ định xét nghiệm / chẩn đoán hình ảnh
                            </span>
                          </h4>

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                            <div className="sm:col-span-6">
                              <label className="block text-xs font-medium text-slate-700 mb-1">
                                Dịch vụ cận lâm sàng *
                              </label>
                              <select
                                value={labForm.serviceId}
                                onChange={(e) =>
                                  setLabForm((p) => ({
                                    ...p,
                                    serviceId: e.target.value,
                                  }))
                                }
                                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                              >
                                <option value="">-- Chọn dịch vụ --</option>
                                {labServices.map((srv) => (
                                  <option key={srv.id} value={srv.id}>
                                    {srv.name} (
                                    {Number(srv.price).toLocaleString("vi-VN")}
                                    đ)
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="sm:col-span-6">
                              <label className="block text-xs font-medium text-slate-700 mb-1">
                                Ghi chú lâm sàng (không bắt buộc)
                              </label>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={labForm.note}
                                  onChange={(e) =>
                                    setLabForm((p) => ({
                                      ...p,
                                      note: e.target.value,
                                    }))
                                  }
                                  placeholder="VD: Lấy máu lúc đói, kiểm tra gan..."
                                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                                />
                                <button
                                  type="submit"
                                  disabled={isCreatingLab}
                                  className="shrink-0 inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 focus:outline-none"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>
                                    {isCreatingLab ? "Đang gửi..." : "Chỉ định"}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </form>
                      )}

                    <div>
                      <h4 className="text-[13px] font-semibold text-slate-700 mb-2.5">
                        Danh sách phiếu chỉ định ({labOrders.length})
                      </h4>

                      {isLoadingLabs ? (
                        <div className="py-8 text-center text-xs text-slate-500">
                          Đang tải danh sách phiếu cận lâm sàng...
                        </div>
                      ) : labOrders.length === 0 ? (
                        <div className="py-8 text-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 text-slate-500 text-[13px]">
                          Chưa có chỉ định cận lâm sàng nào cho ca khám này.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {labOrders.map((order) => {
                            const isCompleted = order.status === "Completed";
                            const isInProgress = order.status === "InProgress";
                            const canDelete =
                              (role === "Admin" || role === "Doctor") &&
                              (role === "Admin" || !isCompleted);

                            return (
                              <div
                                key={order.id}
                                className="p-3.5 rounded-xl border border-slate-200/80 bg-white space-y-2"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-semibold text-sm text-slate-900">
                                        {order.serviceName}
                                      </span>
                                      <span
                                        className={`px-2 py-0.5 rounded-md text-xs font-medium border ${
                                          isCompleted
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                                            : isInProgress
                                              ? "bg-amber-50 text-amber-700 border-amber-200/70"
                                              : "bg-blue-50 text-blue-700 border-blue-200/70"
                                        }`}
                                      >
                                        {isCompleted
                                          ? "Đã trả kết quả"
                                          : isInProgress
                                            ? "Đang thực hiện"
                                            : "Chờ tiếp nhận"}
                                      </span>
                                      {isCompleted && order.isAbnormal && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-red-50 text-red-700 border border-red-200">
                                          <AlertTriangle className="w-3 h-3" />
                                          Bất thường
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                      <span className="font-mono">
                                        {order.id}
                                      </span>{" "}
                                      · {order.category} ·{" "}
                                      <span className="font-mono text-slate-700">
                                        {Number(order.price).toLocaleString(
                                          "vi-VN",
                                        )}
                                        đ
                                      </span>
                                    </p>
                                  </div>

                                  {canDelete && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDeleteLabOrder(order.id)
                                      }
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer focus:outline-none"
                                      title="Hủy phiếu chỉ định"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>

                                {order.note && (
                                  <p className="text-xs text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg">
                                    Ghi chú chỉ định: {order.note}
                                  </p>
                                )}

                                {isCompleted && (
                                  <div
                                    className={`p-3 rounded-lg border text-xs space-y-1 ${
                                      order.isAbnormal
                                        ? "bg-red-50/50 border-red-200/80"
                                        : "bg-emerald-50/40 border-emerald-200/70"
                                    }`}
                                  >
                                    <p className="text-slate-800">
                                      <span className="font-semibold">
                                        Kết quả:
                                      </span>{" "}
                                      <span className="font-mono">
                                        {order.result}
                                      </span>
                                    </p>
                                    {order.normalRange && (
                                      <p className="text-slate-500">
                                        Khoảng tham chiếu: {order.normalRange}
                                      </p>
                                    )}
                                    {order.conclusion && (
                                      <p className="text-slate-800">
                                        <span className="font-semibold">
                                          Kết luận:
                                        </span>{" "}
                                        {order.conclusion}
                                      </p>
                                    )}
                                    <p className="text-[11px] text-slate-500 pt-1">
                                      KTV thực hiện:{" "}
                                      {order.technicianName || "---"}
                                    </p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* TAB 4: CHỈ ĐỊNH LƯU BỆNH THEO DÕI / HỒ SƠ GIƯỜNG LƯU */
                  <div className="space-y-4">
                    {linkedAdmission ? (
                      <div className="p-4 rounded-xl border border-blue-200/80 bg-blue-50/40 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-semibold text-slate-900">
                                Hồ sơ giường lưu #{linkedAdmission.id}
                              </h4>
                              <span
                                className={`px-2 py-0.5 rounded-md text-xs font-medium border ${
                                  linkedAdmission.status === "Active"
                                    ? "bg-blue-50 text-blue-700 border-blue-200"
                                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                }`}
                              >
                                {linkedAdmission.status === "Active"
                                  ? "Đang nằm giường lưu"
                                  : "Đã kết thúc"}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1">
                              {linkedAdmission.departmentName} · Giường{" "}
                              <span className="font-mono font-semibold text-slate-800">
                                {linkedAdmission.bedCode}
                              </span>{" "}
                              ({linkedAdmission.room}) ·{" "}
                              <span className="font-mono">
                                {Number(
                                  linkedAdmission.dailyPrice,
                                ).toLocaleString("vi-VN")}
                                đ/ngày
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="text-xs text-slate-700 bg-white/80 p-3 rounded-lg border border-blue-100 space-y-1">
                          <p>
                            <span className="font-semibold">Chẩn đoán:</span>{" "}
                            {linkedAdmission.diagnosis}
                          </p>
                          {linkedAdmission.status === "Discharged" && (
                            <p className="text-teal-700 font-medium">
                              Thời gian nằm: {linkedAdmission.daysStayed} ngày ·
                              Tiền giường:{" "}
                              <span className="font-mono font-semibold">
                                {Number(
                                  linkedAdmission.totalBedFee || 0,
                                ).toLocaleString("vi-VN")}
                                đ
                              </span>
                            </p>
                          )}
                        </div>

                        <div className="flex justify-end">
                          <Link
                            to="/inpatient"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium transition-colors"
                          >
                            <BedDouble className="w-3.5 h-3.5" />
                            <span>Mở sơ đồ giường & sinh hiệu</span>
                          </Link>
                        </div>
                      </div>
                    ) : (role === "Admin" || role === "Doctor") &&
                      selectedAppointment.status !== "Cancelled" ? (
                      <form
                        onSubmit={handleAdmitFromAppointment}
                        className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3.5"
                      >
                        <h4 className="text-[13px] font-semibold text-slate-800 flex items-center gap-1.5">
                          <BedDouble className="w-4 h-4 text-teal-600" />
                          <span>
                            Chỉ định lưu bệnh theo dõi giường lưu cho ca khám
                            này
                          </span>
                        </h4>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Chọn giường bệnh trống *
                          </label>
                          <select
                            required
                            value={admitForm.bedId}
                            onChange={(e) =>
                              setAdmitForm((p) => ({
                                ...p,
                                bedId: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                          >
                            <option value="">-- Chọn giường trống --</option>
                            {departments.map((dept) => {
                              const freeBeds = availableBeds.filter(
                                (b) => b.departmentId === dept.id,
                              );
                              if (freeBeds.length === 0) return null;
                              return (
                                <optgroup
                                  key={dept.id}
                                  label={`${dept.name} (${dept.floor})`}
                                >
                                  {freeBeds.map((b) => (
                                    <option key={b.id} value={b.id}>
                                      {b.code} ({b.room}) — {b.type} (
                                      {Number(b.dailyPrice).toLocaleString(
                                        "vi-VN",
                                      )}
                                      đ/ngày)
                                    </option>
                                  ))}
                                </optgroup>
                              );
                            })}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Chẩn đoán lưu bệnh *
                          </label>
                          <input
                            type="text"
                            required
                            value={admitForm.diagnosis}
                            onChange={(e) =>
                              setAdmitForm((p) => ({
                                ...p,
                                diagnosis: e.target.value,
                              }))
                            }
                            placeholder="VD: Sốt xuất huyết ngày 3, theo dõi tiểu cầu..."
                            className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Y lệnh / Ghi chú chuyển khoa
                          </label>
                          <input
                            type="text"
                            value={admitForm.note}
                            onChange={(e) =>
                              setAdmitForm((p) => ({
                                ...p,
                                note: e.target.value,
                              }))
                            }
                            placeholder="VD: Truyền dịch, đo sinh hiệu mỗi 4 giờ..."
                            className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                          />
                        </div>

                        <div className="flex justify-end pt-1">
                          <button
                            type="submit"
                            disabled={isAdmitting || availableBeds.length === 0}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium shadow-sm transition-colors cursor-pointer disabled:opacity-60 focus:outline-none"
                          >
                            <BedDouble className="w-3.5 h-3.5" />
                            <span>
                              {isAdmitting
                                ? "Đang xếp giường..."
                                : "Xác nhận xếp giường lưu"}
                            </span>
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="py-8 text-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 text-slate-500 text-[13px]">
                        Ca khám này không có chỉ định điều trị giường lưu.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}

      <ConfirmModal
        isOpen={Boolean(deleteId)}
        title="Xác nhận xóa lịch hẹn"
        message="Bạn có chắc chắn muốn xóa lịch hẹn khám này khỏi hệ thống? Thao tác này không thể hoàn tác."
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
        onClose={() => setDeleteId(null)}
      />
    </>
  );
}
