import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  BedDouble,
  Building2,
  UserPlus,
  Activity,
  HeartPulse,
  Thermometer,
  Wind,
  LogOut,
  Wrench,
  CheckCircle2,
  RotateCcw,
  Search,
  Clock,
  Stethoscope,
  X,
  Plus,
  FileText,
  History,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";

const formatDateTime = (isoStr) => {
  if (!isoStr) return "---";
  return new Date(isoStr).toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const calcDaysElapsed = (admittedAt) => {
  if (!admittedAt) return 1;
  const diff = Date.now() - new Date(admittedAt).getTime();
  return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
};

export default function Inpatient() {
  const [departments, setDepartments] = useState([]);
  const [beds, setBeds] = useState([]);
  const [admissions, setAdmissions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Bộ lọc & Tab chính
  const [mainTab, setMainTab] = useState("map"); // "map" | "history"
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  // Modal Tiếp nhận lưu bệnh
  const [isAdmitModalOpen, setIsAdmitModalOpen] = useState(false);
  const [admitForm, setAdmitForm] = useState({
    patientId: "",
    bedId: "",
    doctorName: "",
    diagnosis: "",
    note: "",
  });
  const [isAdmitting, setIsAdmitting] = useState(false);

  // Modal Hồ sơ giường lưu (Sinh hiệu & Xuất viện)
  const [selectedAdmission, setSelectedAdmission] = useState(null);
  const [detailTab, setDetailTab] = useState("vitals"); // "vitals" | "discharge"
  const [vitalsForm, setVitalsForm] = useState({
    bloodPressure: "",
    heartRate: "",
    temperature: "",
    spo2: "",
    note: "",
  });
  const [isSavingVitals, setIsSavingVitals] = useState(false);

  const [dischargeForm, setDischargeForm] = useState({
    daysOverride: 1,
    dischargeSummary: "",
  });
  const [isDischarging, setIsDischarging] = useState(false);

  const userStr = localStorage.getItem("user");
  const currentUser = userStr ? JSON.parse(userStr) : null;
  const role = currentUser?.role || "Receptionist";

  const canAdmit =
    role === "Admin" || role === "Doctor" || role === "Receptionist";
  const canRecordVitals =
    role === "Admin" || role === "Doctor" || role === "Receptionist";
  const canDischarge = role === "Admin" || role === "Doctor";
  const isAdmin = role === "Admin";

  const fetchData = async (showToast = false) => {
    setIsLoading(true);
    try {
      const [bedMapRes, admRes] = await Promise.all([
        api.get("/inpatient/beds"),
        api.get("/inpatient/admissions"),
      ]);

      setDepartments(bedMapRes.data?.departments || []);
      setBeds(bedMapRes.data?.beds || []);
      setAdmissions(admRes.data || []);

      if (canAdmit) {
        const [patsRes, docsRes] = await Promise.all([
          api.get("/patients"),
          api.get("/doctors"),
        ]);
        setPatients(patsRes.data || []);
        setDoctors(docsRes.data || []);
      }

      if (showToast) toast.success("Đã làm mới dữ liệu giường lưu!");
    } catch (error) {
      console.error("Lỗi tải dữ liệu giường lưu:", error);
      toast.error("Không thể tải dữ liệu sơ đồ giường bệnh!");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Thống kê công suất giường
  const stats = useMemo(() => {
    const total = beds.length;
    const occupied = beds.filter((b) => b.status === "Occupied").length;
    const available = beds.filter((b) => b.status === "Available").length;
    const maintenance = beds.filter((b) => b.status === "Maintenance").length;
    const occupancyRate = total > 0 ? Math.round((occupied / total) * 100) : 0;

    return { total, occupied, available, maintenance, occupancyRate };
  }, [beds]);

  const availableBeds = useMemo(
    () => beds.filter((b) => b.status === "Available"),
    [beds],
  );

  // Lọc giường hiển thị trên sơ đồ
  const filteredBeds = useMemo(() => {
    return beds.filter((bed) => {
      if (deptFilter !== "All" && bed.departmentId !== deptFilter) return false;
      if (statusFilter !== "All" && bed.status !== statusFilter) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const adm = bed.activeAdmission;
        return (
          (bed.code || "").toLowerCase().includes(q) ||
          (bed.room || "").toLowerCase().includes(q) ||
          (bed.type || "").toLowerCase().includes(q) ||
          (adm?.patientName || "").toLowerCase().includes(q) ||
          (adm?.diagnosis || "").toLowerCase().includes(q) ||
          (adm?.id || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [beds, deptFilter, statusFilter, searchTerm]);

  // Danh sách lịch sử đã kết thúc
  const dischargedList = useMemo(() => {
    return admissions
      .filter((a) => a.status === "Discharged")
      .filter((a) => {
        if (deptFilter !== "All" && a.departmentId !== deptFilter) return false;
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          return (
            (a.patientName || "").toLowerCase().includes(q) ||
            (a.bedCode || "").toLowerCase().includes(q) ||
            (a.diagnosis || "").toLowerCase().includes(q) ||
            String(a.id || "")
              .toLowerCase()
              .includes(q)
          );
        }
        return true;
      });
  }, [admissions, deptFilter, searchTerm]);

  // Mở modal tiếp nhận lưu bệnh (có thể gắn sẵn bedId nếu bấm từ giường trống)
  const openAdmitModal = (presetBedId = "") => {
    setAdmitForm({
      patientId: "",
      bedId: presetBedId || availableBeds[0]?.id || "",
      doctorName:
        role === "Doctor"
          ? currentUser?.fullName || ""
          : doctors[0]?.fullName || "",
      diagnosis: "",
      note: "",
    });
    setIsAdmitModalOpen(true);
  };

  // Mở modal chi tiết hồ sơ giường lưu
  const openAdmissionDetail = (admission) => {
    setSelectedAdmission(admission);
    setDetailTab("vitals");
    setVitalsForm({
      bloodPressure: "",
      heartRate: "",
      temperature: "",
      spo2: "",
      note: "",
    });
    setDischargeForm({
      daysOverride:
        admission.status === "Discharged"
          ? admission.daysStayed
          : calcDaysElapsed(admission.admittedAt),
      dischargeSummary: admission.dischargeSummary || "",
    });
  };

  // Xử lý tạo hồ sơ tiếp nhận lưu bệnh
  const handleAdmitSubmit = async (e) => {
    e.preventDefault();
    if (
      !admitForm.patientId ||
      !admitForm.bedId ||
      !admitForm.diagnosis.trim()
    ) {
      toast.error("Vui lòng chọn bệnh nhân, giường bệnh và nhập chẩn đoán!");
      return;
    }

    setIsAdmitting(true);
    try {
      await api.post("/inpatient/admit", {
        patientId: admitForm.patientId,
        bedId: admitForm.bedId,
        doctorName: admitForm.doctorName.trim(),
        diagnosis: admitForm.diagnosis.trim(),
        note: admitForm.note.trim(),
      });
      toast.success(
        "Đã làm thủ tục tiếp nhận lưu bệnh và xếp giường thành công!",
      );
      setIsAdmitModalOpen(false);
      fetchData();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không thể xử lý tiếp nhận lưu bệnh!",
      );
    } finally {
      setIsAdmitting(false);
    }
  };

  // Xử lý lưu sinh hiệu hằng ngày
  const handleAddVitals = async (e) => {
    e.preventDefault();
    if (!selectedAdmission) return;

    const { bloodPressure, heartRate, temperature, spo2, note } = vitalsForm;
    if (!bloodPressure.trim() && !heartRate && !temperature && !spo2) {
      toast.error("Vui lòng nhập ít nhất một chỉ số sinh hiệu!");
      return;
    }

    setIsSavingVitals(true);
    try {
      const res = await api.post(
        `/inpatient/admissions/${selectedAdmission.id}/vitals`,
        {
          bloodPressure: bloodPressure.trim(),
          heartRate,
          temperature,
          spo2,
          note: note.trim(),
        },
      );
      setSelectedAdmission(res.data);
      setVitalsForm({
        bloodPressure: "",
        heartRate: "",
        temperature: "",
        spo2: "",
        note: "",
      });
      toast.success("Đã ghi nhận chỉ số sinh hiệu!");
      fetchData();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không thể lưu nhật ký sinh hiệu!",
      );
    } finally {
      setIsSavingVitals(false);
    }
  };

  // Xử lý xuất viện
  const handleDischarge = async (e) => {
    e.preventDefault();
    if (!selectedAdmission) return;

    setIsDischarging(true);
    try {
      const res = await api.put(
        `/inpatient/admissions/${selectedAdmission.id}/discharge`,
        {
          daysOverride: Number(dischargeForm.daysOverride) || 1,
          dischargeSummary: dischargeForm.dischargeSummary.trim(),
        },
      );
      toast.success(
        `Đã hoàn tất xuất viện (${res.data.daysStayed} ngày · ${Number(
          res.data.totalBedFee,
        ).toLocaleString("vi-VN")}đ) và giải phóng giường!`,
      );
      setSelectedAdmission(null);
      fetchData();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không thể làm kết thúc lưu bệnh!",
      );
    } finally {
      setIsDischarging(false);
    }
  };

  // Admin chuyển trạng thái Trống <-> Bảo trì
  const handleToggleMaintenance = async (e, bed) => {
    e.stopPropagation();
    const nextStatus =
      bed.status === "Maintenance" ? "Available" : "Maintenance";
    try {
      await api.patch(`/inpatient/beds/${bed.id}/status`, {
        status: nextStatus,
      });
      toast.success(
        nextStatus === "Maintenance"
          ? `Đã chuyển giường ${bed.code} sang Bảo trì.`
          : `Giường ${bed.code} đã sẵn sàng đón bệnh nhân.`,
      );
      fetchData();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Không thể cập nhật trạng thái giường!",
      );
    }
  };

  if (isLoading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Đang tải sơ đồ giường bệnh và hồ sơ giường lưu...
      </div>
    );
  }

  return (
    <>
      <div className="space-y-5">
        {/* 1. 4 THẺ THỐNG KÊ CÔNG SUẤT GIƯỜNG */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            onClick={() => {
              setMainTab("map");
              setStatusFilter("All");
            }}
            className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between cursor-pointer hover:border-slate-300 transition-colors"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">
                Tổng số giường bệnh
              </p>
              <p className="text-2xl font-semibold text-slate-900 mt-1">
                {stats.total}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Công suất sử dụng: {stats.occupancyRate}%
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center shrink-0">
              <BedDouble className="w-5 h-5" />
            </div>
          </div>

          <div
            onClick={() => {
              setMainTab("map");
              setStatusFilter(statusFilter === "Occupied" ? "All" : "Occupied");
            }}
            className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between cursor-pointer hover:border-blue-300 transition-colors"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">
                Đang lưu bệnh
              </p>
              <p className="text-2xl font-semibold text-blue-600 mt-1">
                {stats.occupied}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Bệnh nhân đang điều trị
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
          </div>

          <div
            onClick={() => {
              setMainTab("map");
              setStatusFilter(
                statusFilter === "Available" ? "All" : "Available",
              );
            }}
            className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between cursor-pointer hover:border-emerald-300 transition-colors"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">
                Giường trống sẵn sàng
              </p>
              <p className="text-2xl font-semibold text-emerald-700 mt-1">
                {stats.available}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Có thể tiếp nhận ngay
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div
            onClick={() => {
              setMainTab("map");
              setStatusFilter(
                statusFilter === "Maintenance" ? "All" : "Maintenance",
              );
            }}
            className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between cursor-pointer hover:border-amber-300 transition-colors"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">
                Giường đang bảo trì
              </p>
              <p className="text-2xl font-semibold text-slate-700 mt-1">
                {stats.maintenance}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Tạm ngưng tiếp nhận
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 border border-slate-200 flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* 2. THANH ĐIỀU KHIỂN CHÍNH */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Chuyển Tab Sơ đồ / Lịch sử */}
            <div className="flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setMainTab("map")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer focus:outline-none ${
                  mainTab === "map"
                    ? "bg-white text-teal-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <BedDouble className="w-3.5 h-3.5" />
                <span>Sơ đồ giường bệnh</span>
              </button>
              <button
                type="button"
                onClick={() => setMainTab("history")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer focus:outline-none ${
                  mainTab === "history"
                    ? "bg-white text-teal-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Lịch sử xuất viện ({dischargedList.length})</span>
              </button>
            </div>

            {/* Tìm kiếm + Làm mới + Nút Tiếp nhận lưu bệnh */}
            <div className="flex flex-wrap items-center gap-2 justify-end">
              <div className="relative flex-1 sm:flex-initial sm:w-64 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm mã giường, phòng, bệnh nhân..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setDeptFilter("All");
                  setStatusFilter("All");
                  setSearchTerm("");
                  fetchData(true);
                }}
                title="Làm mới"
                className="p-2 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 transition-colors cursor-pointer focus:outline-none"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {canAdmit && (
                <button
                  type="button"
                  onClick={() => openAdmitModal("")}
                  disabled={availableBeds.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium shadow-sm transition-colors cursor-pointer disabled:opacity-50 focus:outline-none"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Tiếp nhận lưu bệnh mới</span>
                </button>
              )}
            </div>
          </div>

          {/* Bộ lọc Khoa */}
          <div className="px-4 py-2.5 bg-slate-50/60 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDeptFilter("All")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer focus:outline-none ${
                deptFilter === "All"
                  ? "bg-teal-600 text-white shadow-xs"
                  : "bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-100"
              }`}
            >
              Tất cả các khoa
            </button>
            {departments.map((dept) => (
              <button
                key={dept.id}
                type="button"
                onClick={() => setDeptFilter(dept.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer focus:outline-none ${
                  deptFilter === dept.id
                    ? "bg-teal-600 text-white shadow-xs"
                    : "bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-100"
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>
                  {dept.name} ({dept.floor})
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 3. NỘI DUNG TAB CHÍNH */}
        {mainTab === "map" ? (
          <div className="space-y-6">
            {departments
              .filter((d) => deptFilter === "All" || d.id === deptFilter)
              .map((dept) => {
                const deptBeds = filteredBeds.filter(
                  (b) => b.departmentId === dept.id,
                );
                if (deptBeds.length === 0) return null;

                const occupiedCount = deptBeds.filter(
                  (b) => b.status === "Occupied",
                ).length;

                return (
                  <div key={dept.id} className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-teal-600" />
                        <h3 className="text-sm font-semibold text-slate-900">
                          {dept.name}
                        </h3>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-medium">
                          {dept.floor}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500">
                        Đang sử dụng:{" "}
                        <strong className="text-slate-800">
                          {occupiedCount}/{deptBeds.length}
                        </strong>{" "}
                        giường
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                      {deptBeds.map((bed) => {
                        const adm = bed.activeAdmission;
                        const isOccupied = bed.status === "Occupied" && adm;
                        const isMaintenance = bed.status === "Maintenance";
                        const latestVital = adm?.vitalsLogs?.[0] || null;

                        return (
                          <div
                            key={bed.id}
                            onClick={() => {
                              if (isOccupied) {
                                openAdmissionDetail(adm);
                              } else if (!isMaintenance && canAdmit) {
                                openAdmitModal(bed.id);
                              }
                            }}
                            className={`bg-white rounded-xl p-4 border shadow-sm transition-all flex flex-col justify-between gap-3 ${
                              isOccupied
                                ? "border-blue-200/90 hover:border-blue-400 hover:shadow-md cursor-pointer"
                                : isMaintenance
                                  ? "border-slate-200/80 bg-slate-50/70 opacity-85"
                                  : canAdmit
                                    ? "border-slate-200/80 hover:border-teal-400 hover:shadow-md cursor-pointer"
                                    : "border-slate-200/80"
                            }`}
                          >
                            {/* Header thẻ giường */}
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-sm text-slate-900">
                                    {bed.code}
                                  </span>
                                  <span className="text-xs text-slate-500">
                                    · {bed.room}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {bed.type} ·{" "}
                                  <span className="font-mono text-slate-700 font-medium">
                                    {Number(bed.dailyPrice).toLocaleString(
                                      "vi-VN",
                                    )}
                                    đ/ngày
                                  </span>
                                </p>
                              </div>

                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border shrink-0 ${
                                  isOccupied
                                    ? "bg-blue-50 text-blue-700 border-blue-200/80"
                                    : isMaintenance
                                      ? "bg-slate-100 text-slate-600 border-slate-200"
                                      : "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    isOccupied
                                      ? "bg-blue-500"
                                      : isMaintenance
                                        ? "bg-slate-400"
                                        : "bg-emerald-500"
                                  }`}
                                />
                                {isOccupied
                                  ? "Đang nằm"
                                  : isMaintenance
                                    ? "Bảo trì"
                                    : "Trống"}
                              </span>
                            </div>

                            {/* Body thẻ giường */}
                            {isOccupied ? (
                              <div className="p-3 rounded-lg bg-blue-50/40 border border-blue-100/80 space-y-1.5">
                                <div className="flex items-baseline justify-between gap-2">
                                  <p className="font-semibold text-sm text-slate-900 truncate">
                                    {adm.patientName}
                                  </p>
                                  <span className="text-[11px] font-mono text-blue-700 shrink-0">
                                    Ngày {calcDaysElapsed(adm.admittedAt)}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 line-clamp-1">
                                  CĐ: {adm.diagnosis}
                                </p>
                                <p className="text-[11px] text-slate-500 flex items-center gap-1">
                                  <Stethoscope className="w-3 h-3 text-teal-600 shrink-0" />
                                  <span className="truncate">
                                    BS. {adm.doctorName}
                                  </span>
                                </p>

                                {latestVital && (
                                  <div className="pt-1.5 mt-1 border-t border-blue-100 flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-700">
                                    {latestVital.bloodPressure !== "---" && (
                                      <span>
                                        HA {latestVital.bloodPressure}
                                      </span>
                                    )}
                                    {latestVital.temperature && (
                                      <span>· {latestVital.temperature}°C</span>
                                    )}
                                    {latestVital.spo2 && (
                                      <span>· SpO2 {latestVital.spo2}%</span>
                                    )}
                                  </div>
                                )}
                              </div>
                            ) : isMaintenance ? (
                              <div className="py-4 text-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-500">
                                Giường đang vệ sinh / bảo trì kỹ thuật
                              </div>
                            ) : (
                              <div className="py-4 text-center rounded-lg border border-dashed border-emerald-200 bg-emerald-50/30 text-xs text-emerald-700 font-medium">
                                {canAdmit
                                  ? "+ Bấm để xếp bệnh nhân tiếp nhận lưu bệnh"
                                  : "Giường đang trống"}
                              </div>
                            )}

                            {/* Footer hành động nhanh */}
                            <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                              {isOccupied ? (
                                <span className="text-blue-700 font-medium">
                                  Xem sinh hiệu & Xuất viện →
                                </span>
                              ) : (
                                <span className="text-slate-400 font-mono">
                                  {bed.id}
                                </span>
                              )}

                              {!isOccupied && isAdmin && (
                                <button
                                  type="button"
                                  onClick={(e) =>
                                    handleToggleMaintenance(e, bed)
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none"
                                  title={
                                    isMaintenance
                                      ? "Mở lại giường trống"
                                      : "Chuyển sang bảo trì"
                                  }
                                >
                                  <Wrench className="w-3 h-3" />
                                  <span>
                                    {isMaintenance ? "Mở giường" : "Bảo trì"}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

            {filteredBeds.length === 0 && (
              <div className="bg-white rounded-xl p-12 text-center border border-slate-200/80 text-sm text-slate-500">
                Không tìm thấy giường bệnh nào khớp với bộ lọc hiện tại.
              </div>
            )}
          </div>
        ) : (
          /* TAB 2: BẢNG LỊCH SỬ XUẤT VIỆN */
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
            {dischargedList.length === 0 ? (
              <div className="py-14 text-center text-sm text-slate-500">
                Chưa có hồ sơ bệnh nhân nào xuất viện.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-medium text-slate-500">
                      <th className="py-3 px-5">Mã hồ sơ</th>
                      <th className="py-3 px-4">Bệnh nhân & Chẩn đoán</th>
                      <th className="py-3 px-4">Khoa / Giường</th>
                      <th className="py-3 px-4">Thời gian nằm bệnh</th>
                      <th className="py-3 px-4 text-right">Tổng tiền giường</th>
                      <th className="py-3 px-5 text-right">Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {dischargedList.map((adm) => (
                      <tr
                        key={adm.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3.5 px-5 font-mono text-xs font-semibold text-slate-900">
                          #{adm.id}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-slate-900">
                            {adm.patientName}
                          </p>
                          <p className="text-xs text-slate-500 truncate max-w-xs">
                            {adm.diagnosis}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-slate-800 text-xs">
                            {adm.departmentName}
                          </p>
                          <p className="text-xs text-slate-500 font-mono">
                            {adm.bedCode} ({adm.room})
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          <p>Vào: {formatDateTime(adm.admittedAt)}</p>
                          <p>Ra: {formatDateTime(adm.dischargedAt)}</p>
                          <span className="inline-block mt-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                            {adm.daysStayed} ngày
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold text-teal-700">
                          {Number(adm.totalBedFee || 0).toLocaleString("vi-VN")}
                          đ
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => openAdmissionDetail(adm)}
                            className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium transition-colors cursor-pointer focus:outline-none"
                          >
                            Xem hồ sơ
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL 1: THỦ TỤC TIẾP NHẬN LƯU BỆNH MỚI */}
      {isAdmitModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setIsAdmitModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Làm thủ tục tiếp nhận lưu bệnh
                    </h2>
                    <p className="text-xs text-slate-500">
                      Xếp giường và mở hồ sơ điều trị giường lưu
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAdmitModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer focus:outline-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={handleAdmitSubmit}
                className="p-6 overflow-y-auto space-y-4"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Chọn bệnh nhân *
                  </label>
                  <select
                    required
                    value={admitForm.patientId}
                    onChange={(e) =>
                      setAdmitForm((p) => ({ ...p, patientId: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  >
                    <option value="">-- Chọn hồ sơ bệnh nhân --</option>
                    {patients.map((pat) => (
                      <option key={pat.id} value={pat.id}>
                        {pat.fullName} ({pat.id}) — {pat.phone || "Chưa có SĐT"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Chọn giường bệnh trống *
                  </label>
                  <select
                    required
                    value={admitForm.bedId}
                    onChange={(e) =>
                      setAdmitForm((p) => ({ ...p, bedId: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  >
                    <option value="">-- Chọn giường trống --</option>
                    {departments.map((dept) => {
                      const deptFreeBeds = availableBeds.filter(
                        (b) => b.departmentId === dept.id,
                      );
                      if (deptFreeBeds.length === 0) return null;
                      return (
                        <optgroup
                          key={dept.id}
                          label={`${dept.name} (${dept.floor})`}
                        >
                          {deptFreeBeds.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.code} ({b.room}) — {b.type} (
                              {Number(b.dailyPrice).toLocaleString("vi-VN")}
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
                    Bác sĩ điều trị phụ trách
                  </label>
                  <select
                    value={admitForm.doctorName}
                    onChange={(e) =>
                      setAdmitForm((p) => ({
                        ...p,
                        doctorName: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  >
                    <option value="">-- Chọn bác sĩ phụ trách --</option>
                    {doctors.map((doc) => (
                      <option key={doc.id} value={doc.fullName}>
                        BS. {doc.fullName} ({doc.specialty || "Đa khoa"})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Chẩn đoán lúc tiếp nhận lưu bệnh *
                  </label>
                  <input
                    type="text"
                    required
                    value={admitForm.diagnosis}
                    onChange={(e) =>
                      setAdmitForm((p) => ({ ...p, diagnosis: e.target.value }))
                    }
                    placeholder="VD: Viêm phổi cấp, cần theo dõi kháng sinh tĩnh mạch"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ghi chú y lệnh / Dặn dò điều dưỡng
                  </label>
                  <textarea
                    rows={2}
                    value={admitForm.note}
                    onChange={(e) =>
                      setAdmitForm((p) => ({ ...p, note: e.target.value }))
                    }
                    placeholder="VD: Theo dõi sinh hiệu 2 lần/ngày, chú ý tiền sử dị ứng..."
                    className="w-full p-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAdmitModalOpen(false)}
                    className="px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium cursor-pointer focus:outline-none"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={isAdmitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium shadow-sm cursor-pointer disabled:opacity-60 focus:outline-none"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {isAdmitting
                        ? "Đang lưu..."
                        : "Xác nhận tiếp nhận lưu bệnh"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* MODAL 2: CHI TIẾT giường lưu - SINH HIỆU & XUẤT VIỆN */}
      {selectedAdmission &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setSelectedAdmission(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900">
                      Hồ sơ giường lưu #{selectedAdmission.id}
                    </h2>
                    <span
                      className={`px-2 py-0.5 rounded-md text-xs font-medium border ${
                        selectedAdmission.status === "Active"
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      }`}
                    >
                      {selectedAdmission.status === "Active"
                        ? "Đang điều trị"
                        : "Đã kết thúc"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedAdmission.patientName} · Giường{" "}
                    <span className="font-mono font-medium text-slate-700">
                      {selectedAdmission.bedCode}
                    </span>{" "}
                    ({selectedAdmission.departmentName})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAdmission(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer focus:outline-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Thanh chuyển tab trong Modal */}
              <div className="flex border-b border-slate-100 bg-slate-50/70 px-6 gap-5 shrink-0">
                <button
                  type="button"
                  onClick={() => setDetailTab("vitals")}
                  className={`flex items-center gap-1.5 py-3 text-xs font-medium border-b-2 transition-colors cursor-pointer focus:outline-none ${
                    detailTab === "vitals"
                      ? "border-teal-600 text-teal-700"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <HeartPulse className="w-3.5 h-3.5" />
                  <span>
                    Theo dõi Sinh hiệu (
                    {selectedAdmission.vitalsLogs?.length || 0})
                  </span>
                </button>

                {selectedAdmission.status === "Active" && canDischarge && (
                  <button
                    type="button"
                    onClick={() => setDetailTab("discharge")}
                    className={`flex items-center gap-1.5 py-3 text-xs font-medium border-b-2 transition-colors cursor-pointer focus:outline-none ${
                      detailTab === "discharge"
                        ? "border-teal-600 text-teal-700"
                        : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Kết thúc lưu bệnh</span>
                  </button>
                )}
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-5">
                {/* Thông tin tóm tắt ca giường lưu */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200/70 text-xs">
                  <div>
                    <span className="text-slate-500 block">
                      Tiếp nhận lưu bệnh lúc
                    </span>
                    <span className="font-medium text-slate-900 mt-0.5 block">
                      {formatDateTime(selectedAdmission.admittedAt)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">
                      Bác sĩ điều trị
                    </span>
                    <span className="font-medium text-slate-900 mt-0.5 block">
                      BS. {selectedAdmission.doctorName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Đơn giá giường</span>
                    <span className="font-mono font-medium text-slate-900 mt-0.5 block">
                      {Number(selectedAdmission.dailyPrice).toLocaleString(
                        "vi-VN",
                      )}
                      đ/ngày
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">
                      {selectedAdmission.status === "Active"
                        ? "Tạm tính tiền giường"
                        : "Tổng tiền giường"}
                    </span>
                    <span className="font-mono font-semibold text-teal-700 mt-0.5 block">
                      {(selectedAdmission.status === "Active"
                        ? calcDaysElapsed(selectedAdmission.admittedAt) *
                          Number(selectedAdmission.dailyPrice)
                        : Number(selectedAdmission.totalBedFee || 0)
                      ).toLocaleString("vi-VN")}
                      đ
                    </span>
                  </div>
                  <div className="col-span-2 sm:col-span-4 pt-2 border-t border-slate-200/70">
                    <span className="text-slate-500">Chẩn đoán: </span>
                    <span className="font-medium text-slate-900">
                      {selectedAdmission.diagnosis}
                    </span>
                  </div>
                </div>

                {selectedAdmission.status === "Discharged" && (
                  <div className="p-4 rounded-lg bg-emerald-50/60 border border-emerald-200/70 text-xs space-y-1">
                    <p className="font-semibold text-emerald-800 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      Tóm tắt ra viện ({selectedAdmission.daysStayed} ngày ·{" "}
                      {formatDateTime(selectedAdmission.dischargedAt)})
                    </p>
                    <p className="text-slate-800">
                      {selectedAdmission.dischargeSummary}
                    </p>
                  </div>
                )}

                {detailTab === "vitals" ? (
                  <div className="space-y-4">
                    {/* Form thêm nhật ký sinh hiệu (khi đang nằm) */}
                    {selectedAdmission.status === "Active" &&
                      canRecordVitals && (
                        <form
                          onSubmit={handleAddVitals}
                          className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3"
                        >
                          <h4 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                            <HeartPulse className="w-3.5 h-3.5 text-teal-600" />
                            <span>Cập nhật sinh hiệu hằng ngày</span>
                          </h4>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                Huyết áp (mmHg)
                              </label>
                              <input
                                type="text"
                                value={vitalsForm.bloodPressure}
                                onChange={(e) =>
                                  setVitalsForm((p) => ({
                                    ...p,
                                    bloodPressure: e.target.value,
                                  }))
                                }
                                placeholder="120/80"
                                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                Nhịp tim (l/p)
                              </label>
                              <input
                                type="number"
                                value={vitalsForm.heartRate}
                                onChange={(e) =>
                                  setVitalsForm((p) => ({
                                    ...p,
                                    heartRate: e.target.value,
                                  }))
                                }
                                placeholder="78"
                                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                Nhiệt độ (°C)
                              </label>
                              <input
                                type="number"
                                step="0.1"
                                value={vitalsForm.temperature}
                                onChange={(e) =>
                                  setVitalsForm((p) => ({
                                    ...p,
                                    temperature: e.target.value,
                                  }))
                                }
                                placeholder="37.2"
                                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                SpO2 (%)
                              </label>
                              <input
                                type="number"
                                max="100"
                                value={vitalsForm.spo2}
                                onChange={(e) =>
                                  setVitalsForm((p) => ({
                                    ...p,
                                    spo2: e.target.value,
                                  }))
                                }
                                placeholder="98"
                                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                              />
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={vitalsForm.note}
                              onChange={(e) =>
                                setVitalsForm((p) => ({
                                  ...p,
                                  note: e.target.value,
                                }))
                              }
                              placeholder="Ghi chú diễn biến lâm sàng, đáp ứng thuốc..."
                              className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                            />
                            <button
                              type="submit"
                              disabled={isSavingVitals}
                              className="shrink-0 inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer disabled:opacity-60 focus:outline-none"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>
                                {isSavingVitals ? "Đang lưu..." : "Ghi nhận"}
                              </span>
                            </button>
                          </div>
                        </form>
                      )}

                    {/* Danh sách nhật ký sinh hiệu */}
                    <div>
                      <h4 className="text-xs font-semibold text-slate-700 mb-2">
                        Lịch sử đo sinh hiệu
                      </h4>
                      {!selectedAdmission.vitalsLogs ||
                      selectedAdmission.vitalsLogs.length === 0 ? (
                        <div className="py-8 text-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-500">
                          Chưa có bản ghi sinh hiệu nào.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {selectedAdmission.vitalsLogs.map((log) => (
                            <div
                              key={log.id}
                              className="p-3 rounded-lg border border-slate-200/80 bg-white text-xs space-y-1.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-3 font-mono font-medium text-slate-800">
                                  <span className="inline-flex items-center gap-1">
                                    <Activity className="w-3.5 h-3.5 text-rose-500" />
                                    HA: {log.bloodPressure}
                                  </span>
                                  {log.heartRate && (
                                    <span className="inline-flex items-center gap-1">
                                      <HeartPulse className="w-3.5 h-3.5 text-red-500" />
                                      {log.heartRate} l/p
                                    </span>
                                  )}
                                  {log.temperature && (
                                    <span className="inline-flex items-center gap-1">
                                      <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                                      {log.temperature}°C
                                    </span>
                                  )}
                                  {log.spo2 && (
                                    <span className="inline-flex items-center gap-1">
                                      <Wind className="w-3.5 h-3.5 text-sky-500" />
                                      SpO2: {log.spo2}%
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {formatDateTime(log.recordedAt)}
                                </span>
                              </div>
                              {log.note && (
                                <p className="text-slate-600">{log.note}</p>
                              )}
                              <p className="text-[11px] text-slate-400">
                                Người ghi: {log.recordedBy}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* TAB XUẤT VIỆN */
                  <form onSubmit={handleDischarge} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Số ngày nằm bệnh thực tế *
                        </label>
                        <input
                          type="number"
                          min="1"
                          required
                          value={dischargeForm.daysOverride}
                          onChange={(e) =>
                            setDischargeForm((p) => ({
                              ...p,
                              daysOverride: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm font-mono font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                        />
                        <p className="text-[11px] text-slate-500 mt-1">
                          Tự động tính từ ngày tiếp nhận lưu bệnh (có thể điều
                          chỉnh).
                        </p>
                      </div>

                      <div className="p-3.5 rounded-lg bg-teal-50/70 border border-teal-100 flex flex-col justify-center">
                        <span className="text-xs text-teal-800">
                          Tổng tiền giường xuất viện
                        </span>
                        <span className="text-xl font-bold font-mono text-teal-700 mt-0.5">
                          {(
                            Math.max(
                              1,
                              Number(dischargeForm.daysOverride) || 1,
                            ) * Number(selectedAdmission.dailyPrice || 0)
                          ).toLocaleString("vi-VN")}
                          đ
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Tóm tắt bệnh án & Lời dặn khi ra viện
                      </label>
                      <textarea
                        rows={3}
                        value={dischargeForm.dischargeSummary}
                        onChange={(e) =>
                          setDischargeForm((p) => ({
                            ...p,
                            dischargeSummary: e.target.value,
                          }))
                        }
                        placeholder="VD: Tình trạng ổn định, hết sốt, uống thuốc theo đơn và tái khám sau 7 ngày..."
                        className="w-full p-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                      />
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailTab("vitals")}
                        className="px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium cursor-pointer focus:outline-none"
                      >
                        Quay lại
                      </button>
                      <button
                        type="submit"
                        disabled={isDischarging}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium shadow-sm cursor-pointer disabled:opacity-60 focus:outline-none"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>
                          {isDischarging
                            ? "Đang xử lý..."
                            : "Xác nhận Kết thúc điều trị & Giải phóng giường"}
                        </span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
