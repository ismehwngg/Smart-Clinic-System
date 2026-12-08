import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Pill,
  PackagePlus,
  AlertTriangle,
  CalendarClock,
  History,
  Search,
  RotateCcw,
  Plus,
  Edit3,
  Trash2,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Boxes,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import ConfirmModal from "../../components/common/ConfirmModal";

const formatCurrency = (val) =>
  `${(Number(val) || 0).toLocaleString("vi-VN")}đ`;

const formatDate = (dateStr) => {
  if (!dateStr) return "---";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const getExpiryStatus = (expiryDate) => {
  if (!expiryDate) return { status: "normal", daysLeft: null };
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDate);
  exp.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { status: "expired", daysLeft: diffDays };
  if (diffDays <= 30) return { status: "expiringSoon", daysLeft: diffDays };
  return { status: "normal", daysLeft: diffDays };
};

export default function Medicines() {
  const [medicines, setMedicines] = useState([]);
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Tab chính: 'inventory' | 'logs'
  const [activeTab, setActiveTab] = useState("inventory");

  // Bộ lọc
  const [filterType, setFilterType] = useState("All"); // 'All' | 'lowStock' | 'expiringSoon'
  const [searchTerm, setSearchTerm] = useState("");

  // Modal Nhập kho
  const [importMed, setImportMed] = useState(null);
  const [importForm, setImportForm] = useState({
    quantity: 50,
    batchNumber: "",
    expiryDate: "",
    note: "",
  });
  const [isSubmittingImport, setIsSubmittingImport] = useState(false);

  // Modal Thêm / Sửa thuốc (Chỉ Admin)
  const [isMedModalOpen, setIsMedModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState(null);
  const [medForm, setMedForm] = useState({
    name: "",
    unit: "Viên",
    price: 2000,
    category: "Giảm đau, hạ sốt",
    stock: 0,
    minStock: 30,
    batchNumber: "",
    expiryDate: "",
  });
  const [isSavingMed, setIsSavingMed] = useState(false);

  // Modal Xóa thuốc
  const [deleteId, setDeleteId] = useState(null);

  const userStr = localStorage.getItem("user");
  const currentUser = userStr ? JSON.parse(userStr) : null;
  const role = currentUser?.role || "Receptionist";
  const canImport = role === "Admin" || role === "Receptionist";
  const isAdmin = role === "Admin";

  const fetchData = async (showToast = false) => {
    setIsLoading(true);
    try {
      const requests = [api.get("/medicines")];
      if (canImport) {
        requests.push(api.get("/medicines/logs"));
      }
      const [medRes, logRes] = await Promise.all(requests);
      setMedicines(medRes.data || []);
      if (logRes?.data) {
        setLogs(logRes.data);
      }
      if (showToast) toast.success("Đã làm mới dữ liệu kho dược!");
    } catch (error) {
      console.error("Lỗi tải kho dược:", error);
      toast.error("Không thể tải dữ liệu kho thuốc!");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Thống kê nhanh
  const stats = useMemo(() => {
    const totalItems = medicines.length;
    const totalUnits = medicines.reduce(
      (s, m) => s + (Number(m.stock) || 0),
      0,
    );
    const lowStockCount = medicines.filter(
      (m) => (Number(m.stock) || 0) <= (Number(m.minStock) || 0),
    ).length;
    const expiringCount = medicines.filter((m) => {
      const { status } = getExpiryStatus(m.expiryDate);
      return status === "expiringSoon" || status === "expired";
    }).length;

    return { totalItems, totalUnits, lowStockCount, expiringCount };
  }, [medicines]);

  // Danh sách thuốc sau khi lọc
  const filteredMedicines = useMemo(() => {
    return medicines.filter((m) => {
      if (filterType === "lowStock") {
        if ((Number(m.stock) || 0) > (Number(m.minStock) || 0)) return false;
      } else if (filterType === "expiringSoon") {
        const { status } = getExpiryStatus(m.expiryDate);
        if (status !== "expiringSoon" && status !== "expired") return false;
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return (
          (m.name || "").toLowerCase().includes(q) ||
          (m.category || "").toLowerCase().includes(q) ||
          (m.batchNumber || "").toLowerCase().includes(q) ||
          String(m.id || "")
            .toLowerCase()
            .includes(q)
        );
      }
      return true;
    });
  }, [medicines, filterType, searchTerm]);

  // Mở Modal Nhập kho
  const openImportModal = (med) => {
    setImportMed(med);
    setImportForm({
      quantity: 50,
      batchNumber: med.batchNumber || "",
      expiryDate: med.expiryDate || "",
      note: "",
    });
  };

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    if (!importMed) return;

    const qty = Number(importForm.quantity);
    if (!qty || qty <= 0) {
      toast.error("Số lượng nhập phải lớn hơn 0!");
      return;
    }

    setIsSubmittingImport(true);
    try {
      await api.post(`/medicines/${importMed.id}/import`, {
        quantity: qty,
        batchNumber: importForm.batchNumber,
        expiryDate: importForm.expiryDate,
        note: importForm.note,
      });
      toast.success(`Đã nhập thêm ${qty} ${importMed.unit} ${importMed.name}!`);
      setImportMed(null);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Không thể nhập kho!");
    } finally {
      setIsSubmittingImport(false);
    }
  };

  // Mở Modal Thêm / Sửa thuốc
  const openAddModal = () => {
    setEditingMed(null);
    setMedForm({
      name: "",
      unit: "Viên",
      price: 2000,
      category: "Giảm đau, hạ sốt",
      stock: 100,
      minStock: 30,
      batchNumber: "",
      expiryDate: "",
    });
    setIsMedModalOpen(true);
  };

  const openEditModal = (med) => {
    setEditingMed(med);
    setMedForm({
      name: med.name || "",
      unit: med.unit || "Viên",
      price: med.price || 0,
      category: med.category || "",
      stock: med.stock || 0,
      minStock: med.minStock || 20,
      batchNumber: med.batchNumber || "",
      expiryDate: med.expiryDate || "",
    });
    setIsMedModalOpen(true);
  };

  const handleSaveMedicine = async (e) => {
    e.preventDefault();
    if (!medForm.name.trim()) {
      toast.error("Vui lòng nhập tên thuốc!");
      return;
    }

    setIsSavingMed(true);
    try {
      if (editingMed) {
        await api.put(`/medicines/${editingMed.id}`, medForm);
        toast.success("Đã cập nhật thông tin thuốc!");
      } else {
        await api.post("/medicines", medForm);
        toast.success("Đã thêm đầu thuốc mới vào kho!");
      }
      setIsMedModalOpen(false);
      fetchData();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không thể lưu thông tin thuốc!",
      );
    } finally {
      setIsSavingMed(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/medicines/${deleteId}`);
      setMedicines((prev) => prev.filter((m) => m.id !== deleteId));
      toast.success("Đã xóa thuốc khỏi danh mục!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Không thể xóa thuốc này!");
    } finally {
      setDeleteId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Đang tải dữ liệu kho dược và tồn kho...
      </div>
    );
  }

  return (
    <>
      <div className="space-y-5">
        {/* 1. 4 THẺ TÓM TẮT KHO DƯỢC */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Tổng đầu thuốc
              </p>
              <p className="text-2xl font-semibold text-slate-900 mt-1">
                {stats.totalItems}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Đang lưu hành</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center shrink-0">
              <Pill className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Tổng tồn kho</p>
              <p className="text-2xl font-semibold text-slate-900 mt-1 font-mono">
                {stats.totalUnits.toLocaleString("vi-VN")}
              </p>
              <p className="text-xs text-emerald-600 font-medium mt-0.5">
                Đơn vị sẵn sàng cấp phát
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
              <Boxes className="w-5 h-5" />
            </div>
          </div>

          <div
            onClick={() => {
              setActiveTab("inventory");
              setFilterType(filterType === "lowStock" ? "All" : "lowStock");
            }}
            className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between cursor-pointer hover:border-amber-300 transition-colors"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">Sắp hết hàng</p>
              <p className="text-2xl font-semibold text-amber-600 mt-1">
                {stats.lowStockCount}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Dưới ngưỡng tối thiểu
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>

          <div
            onClick={() => {
              setActiveTab("inventory");
              setFilterType(
                filterType === "expiringSoon" ? "All" : "expiringSoon",
              );
            }}
            className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between cursor-pointer hover:border-red-300 transition-colors"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">
                Cận date (&le; 30 ngày)
              </p>
              <p className="text-2xl font-semibold text-red-600 mt-1">
                {stats.expiringCount}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Cần kiểm tra lô hàng
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 border border-red-100 flex items-center justify-center shrink-0">
              <CalendarClock className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* 2. KHỐI NỘI DUNG CHÍNH */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          {/* Thanh Tab chính + Toolbar */}
          <div className="px-4 pt-3 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveTab("inventory")}
                className={`inline-flex items-center gap-2 pb-3 text-sm font-medium border-b-2 transition-colors cursor-pointer focus:outline-none ${
                  activeTab === "inventory"
                    ? "border-teal-600 text-teal-700"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                <Pill className="w-4 h-4" />
                <span>Danh mục & Tồn kho</span>
              </button>

              {canImport && (
                <button
                  type="button"
                  onClick={() => setActiveTab("logs")}
                  className={`inline-flex items-center gap-2 pb-3 text-sm font-medium border-b-2 transition-colors cursor-pointer focus:outline-none ${
                    activeTab === "logs"
                      ? "border-teal-600 text-teal-700"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <History className="w-4 h-4" />
                  <span>Lịch sử Xuất / Nhập kho</span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-semibold leading-none">
                    {logs.length}
                  </span>
                </button>
              )}
            </div>

            {activeTab === "inventory" && (
              <div className="flex flex-wrap items-center gap-2 pb-3">
                <div className="relative flex-1 sm:flex-initial sm:w-60">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Tìm tên thuốc, nhóm, số lô..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFilterType("All");
                    setSearchTerm("");
                    fetchData(true);
                  }}
                  title="Làm mới"
                  className="p-2 rounded-lg bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 border border-slate-200 transition-colors cursor-pointer focus:outline-none"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={openAddModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium shadow-sm transition-colors cursor-pointer focus:outline-none"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Thêm thuốc mới</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* TAB 1: DANH MỤC & TỒN KHO */}
          {activeTab === "inventory" ? (
            <>
              {/* Bộ lọc trạng thái cảnh báo */}
              <div className="px-4 py-2.5 bg-slate-50/60 border-b border-slate-100 flex flex-wrap items-center gap-1.5">
                {[
                  {
                    key: "All",
                    label: "Tất cả thuốc",
                    count: stats.totalItems,
                  },
                  {
                    key: "lowStock",
                    label: "Sắp hết hàng",
                    count: stats.lowStockCount,
                  },
                  {
                    key: "expiringSoon",
                    label: "Cận date / Hết hạn",
                    count: stats.expiringCount,
                  },
                ].map((opt) => {
                  const active = filterType === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setFilterType(opt.key)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer focus:outline-none ${
                        active
                          ? "bg-teal-600 text-white"
                          : "bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-100"
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-xs font-semibold leading-none ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {opt.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {filteredMedicines.length === 0 ? (
                <div className="py-14 text-center text-sm text-slate-500">
                  Không có loại thuốc nào khớp với bộ lọc hiện tại.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-medium text-slate-500">
                        <th className="py-3 px-5">Tên thuốc & Nhóm</th>
                        <th className="py-3 px-4">Số lô & Hạn dùng</th>
                        <th className="py-3 px-4 text-right">Đơn giá</th>
                        <th className="py-3 px-4 text-center">Tồn kho</th>
                        <th className="py-3 px-4">Cảnh báo</th>
                        <th className="py-3 px-5 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredMedicines.map((med) => {
                        const stock = Number(med.stock) || 0;
                        const minStock = Number(med.minStock) || 0;
                        const isOut = stock <= 0;
                        const isLow = !isOut && stock <= minStock;
                        const expInfo = getExpiryStatus(med.expiryDate);

                        return (
                          <tr
                            key={med.id}
                            className="hover:bg-slate-50/70 transition-colors"
                          >
                            <td className="py-3.5 px-5">
                              <p className="font-semibold text-slate-900">
                                {med.name}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                <span className="font-mono">{med.id}</span> ·{" "}
                                {med.category || "Khác"}
                              </p>
                            </td>

                            <td className="py-3.5 px-4 text-xs">
                              <p className="font-mono font-medium text-slate-700">
                                {med.batchNumber || "Chưa có lô"}
                              </p>
                              <p
                                className={`mt-0.5 ${
                                  expInfo.status === "expired"
                                    ? "text-red-600 font-semibold"
                                    : expInfo.status === "expiringSoon"
                                      ? "text-amber-600 font-medium"
                                      : "text-slate-500"
                                }`}
                              >
                                HSD: {formatDate(med.expiryDate)}
                              </p>
                            </td>

                            <td className="py-3.5 px-4 text-right font-mono text-slate-800">
                              {formatCurrency(med.price)}
                              <span className="text-xs text-slate-500 font-sans">
                                /{med.unit}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-md font-mono text-xs font-semibold border ${
                                  isOut
                                    ? "bg-red-50 text-red-700 border-red-200"
                                    : isLow
                                      ? "bg-amber-50 text-amber-700 border-amber-200"
                                      : "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                                }`}
                              >
                                {stock} {med.unit}
                              </span>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                Tối thiểu: {minStock}
                              </p>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="flex flex-wrap gap-1">
                                {isOut && (
                                  <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-xs font-medium">
                                    Hết hàng
                                  </span>
                                )}
                                {isLow && (
                                  <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-xs font-medium">
                                    Sắp hết
                                  </span>
                                )}
                                {expInfo.status === "expired" && (
                                  <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-xs font-medium">
                                    Đã hết hạn
                                  </span>
                                )}
                                {expInfo.status === "expiringSoon" && (
                                  <span className="px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 text-xs font-medium">
                                    Còn {expInfo.daysLeft} ngày
                                  </span>
                                )}
                                {!isOut &&
                                  !isLow &&
                                  expInfo.status === "normal" && (
                                    <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                                      <CheckCircle2 className="w-3.5 h-3.5" />{" "}
                                      Ổn định
                                    </span>
                                  )}
                              </div>
                            </td>

                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {canImport && (
                                  <button
                                    type="button"
                                    onClick={() => openImportModal(med)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200/80 text-xs font-medium transition-colors cursor-pointer focus:outline-none"
                                  >
                                    <PackagePlus className="w-3.5 h-3.5" />
                                    <span>Nhập kho</span>
                                  </button>
                                )}

                                {isAdmin && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(med)}
                                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors cursor-pointer focus:outline-none"
                                      title="Chỉnh sửa thông tin"
                                    >
                                      <Edit3 className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteId(med.id)}
                                      className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 transition-colors cursor-pointer focus:outline-none"
                                      title="Xóa thuốc"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            /* TAB 2: LỊCH SỬ XUẤT / NHẬP KHO */
            <div className="overflow-x-auto">
              {logs.length === 0 ? (
                <div className="py-14 text-center text-sm text-slate-500">
                  Chưa có giao dịch xuất/nhập kho nào được ghi nhận.
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-medium text-slate-500">
                      <th className="py-3 px-5">Mã phiếu</th>
                      <th className="py-3 px-4">Loại</th>
                      <th className="py-3 px-4">Tên thuốc</th>
                      <th className="py-3 px-4 text-center">Số lượng</th>
                      <th className="py-3 px-4">Ghi chú</th>
                      <th className="py-3 px-5 text-right">
                        Người thực hiện & Thời gian
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {logs.map((log) => {
                      const isIn = log.type === "IN";
                      return (
                        <tr key={log.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-5 font-mono text-xs font-medium text-slate-600">
                            {log.id}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border ${
                                isIn
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                                  : "bg-blue-50 text-blue-700 border-blue-200/70"
                              }`}
                            >
                              {isIn ? (
                                <ArrowDownLeft className="w-3 h-3" />
                              ) : (
                                <ArrowUpRight className="w-3 h-3" />
                              )}
                              {isIn ? "Nhập kho" : "Xuất bán"}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900">
                            {log.medicineName}
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-semibold">
                            <span
                              className={
                                isIn ? "text-emerald-700" : "text-blue-700"
                              }
                            >
                              {isIn ? `+${log.quantity}` : `-${log.quantity}`}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">
                            {log.note}
                          </td>
                          <td className="py-3 px-5 text-right text-xs text-slate-500">
                            <p className="font-medium text-slate-700">
                              {log.createdBy}
                            </p>
                            <p>
                              {new Date(log.createdAt).toLocaleString("vi-VN")}
                            </p>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>

      {/* MODAL NHẬP KHO */}
      {importMed &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setImportMed(null)}
          >
            <form
              onSubmit={handleImportSubmit}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Nhập thêm lô thuốc
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {importMed.name} · Hiện tồn: {importMed.stock}{" "}
                    {importMed.unit}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setImportMed(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer focus:outline-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Số lượng nhập thêm ({importMed.unit}){" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={importForm.quantity}
                    onChange={(e) =>
                      setImportForm((p) => ({ ...p, quantity: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Số lô mới (nếu đổi)
                    </label>
                    <input
                      type="text"
                      value={importForm.batchNumber}
                      onChange={(e) =>
                        setImportForm((p) => ({
                          ...p,
                          batchNumber: e.target.value,
                        }))
                      }
                      placeholder="LOT-2612X"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Hạn sử dụng mới
                    </label>
                    <input
                      type="date"
                      value={importForm.expiryDate}
                      onChange={(e) =>
                        setImportForm((p) => ({
                          ...p,
                          expiryDate: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ghi chú phiếu nhập
                  </label>
                  <input
                    type="text"
                    value={importForm.note}
                    onChange={(e) =>
                      setImportForm((p) => ({ ...p, note: e.target.value }))
                    }
                    placeholder="VD: Nhập bổ sung từ nhà cung cấp Dược Hà Nội"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setImportMed(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer focus:outline-none"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingImport}
                  className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer disabled:opacity-60 focus:outline-none"
                >
                  {isSubmittingImport ? "Đang nhập..." : "Xác nhận nhập kho"}
                </button>
              </div>
            </form>
          </div>,
          document.body,
        )}

      {/* MODAL THÊM / SỬA ĐẦU THUỐC (ADMIN) */}
      {isMedModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setIsMedModalOpen(false)}
          >
            <form
              onSubmit={handleSaveMedicine}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900">
                  {editingMed
                    ? `Cập nhật thuốc #${editingMed.id}`
                    : "Thêm đầu thuốc mới"}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsMedModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer focus:outline-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Tên thuốc / Hoạt chất{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={medForm.name}
                      onChange={(e) =>
                        setMedForm((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="VD: Ibuprofen 400mg"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Đơn vị tính
                    </label>
                    <select
                      value={medForm.unit}
                      onChange={(e) =>
                        setMedForm((p) => ({ ...p, unit: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    >
                      <option value="Viên">Viên</option>
                      <option value="Gói">Gói</option>
                      <option value="Chai">Chai</option>
                      <option value="Tuýp">Tuýp</option>
                      <option value="Hộp">Hộp</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nhóm thuốc
                    </label>
                    <input
                      type="text"
                      value={medForm.category}
                      onChange={(e) =>
                        setMedForm((p) => ({ ...p, category: e.target.value }))
                      }
                      placeholder="VD: Kháng sinh, Dạ dày..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Đơn giá bán (VNĐ)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={medForm.price}
                      onChange={(e) =>
                        setMedForm((p) => ({ ...p, price: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {!editingMed && (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Tồn kho ban đầu
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={medForm.stock}
                        onChange={(e) =>
                          setMedForm((p) => ({ ...p, stock: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                      />
                    </div>
                  )}
                  <div className={editingMed ? "col-span-2" : ""}>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Ngưỡng cảnh báo sắp hết
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={medForm.minStock}
                      onChange={(e) =>
                        setMedForm((p) => ({ ...p, minStock: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Số lô
                    </label>
                    <input
                      type="text"
                      value={medForm.batchNumber}
                      onChange={(e) =>
                        setMedForm((p) => ({
                          ...p,
                          batchNumber: e.target.value,
                        }))
                      }
                      placeholder="LOT-2612A"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Hạn sử dụng
                    </label>
                    <input
                      type="date"
                      value={medForm.expiryDate}
                      onChange={(e) =>
                        setMedForm((p) => ({
                          ...p,
                          expiryDate: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                    />
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsMedModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer focus:outline-none"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSavingMed}
                  className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer disabled:opacity-60 focus:outline-none"
                >
                  {isSavingMed
                    ? "Đang lưu..."
                    : editingMed
                      ? "Lưu thay đổi"
                      : "Thêm vào kho"}
                </button>
              </div>
            </form>
          </div>,
          document.body,
        )}

      <ConfirmModal
        isOpen={Boolean(deleteId)}
        title="Xác nhận xóa đầu thuốc"
        message="Bạn có chắc chắn muốn xóa thuốc này khỏi danh mục kho dược?"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
        onClose={() => setDeleteId(null)}
      />
    </>
  );
}
