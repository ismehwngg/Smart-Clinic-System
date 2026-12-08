import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  FlaskConical,
  Clock,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Search,
  RotateCcw,
  Play,
  FileCheck2,
  Eye,
  X,
  Stethoscope,
  User,
  ClipboardList,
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

export default function Labs() {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Bộ lọc
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  // Modal tiếp nhận / trả kết quả
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [resultForm, setResultForm] = useState({
    result: "",
    conclusion: "",
    isAbnormal: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const userStr = localStorage.getItem("user");
  const currentUser = userStr ? JSON.parse(userStr) : null;
  const role = currentUser?.role || "Receptionist";
  const canProcess = role === "Admin" || role === "Technician";

  const fetchOrders = async (showToast = false) => {
    setIsLoading(true);
    try {
      const res = await api.get("/labs");
      setOrders(res.data || []);
      if (showToast) toast.success("Đã làm mới danh sách phiếu cận lâm sàng!");
    } catch (error) {
      console.error("Lỗi tải phiếu cận lâm sàng:", error);
      toast.error("Không thể tải danh sách phiếu cận lâm sàng!");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Thống kê nhanh
  const stats = useMemo(() => {
    const total = orders.length;
    const pending = orders.filter((o) => o.status === "Pending").length;
    const inProgress = orders.filter((o) => o.status === "InProgress").length;
    const completed = orders.filter((o) => o.status === "Completed").length;
    const abnormal = orders.filter(
      (o) => o.status === "Completed" && o.isAbnormal,
    ).length;

    return { total, pending, inProgress, completed, abnormal };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter === "Abnormal") {
        if (!(o.status === "Completed" && o.isAbnormal)) return false;
      } else if (statusFilter !== "All" && o.status !== statusFilter) {
        return false;
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return (
          (o.patientName || "").toLowerCase().includes(q) ||
          (o.serviceName || "").toLowerCase().includes(q) ||
          (o.doctorName || "").toLowerCase().includes(q) ||
          String(o.id || "")
            .toLowerCase()
            .includes(q) ||
          String(o.appointmentId || "")
            .toLowerCase()
            .includes(q)
        );
      }
      return true;
    });
  }, [orders, statusFilter, searchTerm]);

  // Tiếp nhận nhanh phiếu (Pending -> InProgress)
  const handleAcceptOrder = async (order) => {
    try {
      const res = await api.put(`/labs/${order.id}`, { status: "InProgress" });
      setOrders((prev) =>
        prev.map((item) => (item.id === order.id ? res.data : item)),
      );
      toast.success(`Đã tiếp nhận phiếu ${order.id}!`);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không thể tiếp nhận phiếu này!",
      );
    }
  };

  // Mở Modal xem / nhập kết quả
  const openOrderModal = (order) => {
    setSelectedOrder(order);
    setResultForm({
      result: order.result || "",
      conclusion: order.conclusion || "",
      isAbnormal: Boolean(order.isAbnormal),
    });
  };

  // Lưu kết quả (nháp InProgress hoặc hoàn tất Completed)
  const handleSaveResult = async (targetStatus) => {
    if (!selectedOrder) return;

    if (targetStatus === "Completed" && !resultForm.result.trim()) {
      toast.error("Vui lòng nhập chỉ số / kết quả trước khi trả phiếu!");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.put(`/labs/${selectedOrder.id}`, {
        status: targetStatus,
        result: resultForm.result.trim(),
        conclusion: resultForm.conclusion.trim(),
        isAbnormal: resultForm.isAbnormal,
      });

      setOrders((prev) =>
        prev.map((item) => (item.id === selectedOrder.id ? res.data : item)),
      );
      toast.success(
        targetStatus === "Completed"
          ? `Đã trả kết quả cho phiếu ${selectedOrder.id}!`
          : "Đã lưu nháp kết quả cận lâm sàng!",
      );
      setSelectedOrder(null);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không thể lưu kết quả xét nghiệm!",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStatusBadge = (order) => {
    if (order.status === "Completed") {
      return (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/70">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Đã trả kết quả
          </span>
          {order.isAbnormal && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-red-50 text-red-700 border border-red-200">
              <AlertTriangle className="w-3 h-3" />
              Bất thường
            </span>
          )}
        </div>
      );
    }

    if (order.status === "InProgress") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/70">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          Đang thực hiện
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200/70">
        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
        Chờ tiếp nhận
      </span>
    );
  };

  const filterTabs = [
    { key: "All", label: "Tất cả", count: stats.total },
    { key: "Pending", label: "Chờ tiếp nhận", count: stats.pending },
    { key: "InProgress", label: "Đang thực hiện", count: stats.inProgress },
    { key: "Completed", label: "Đã trả kết quả", count: stats.completed },
    { key: "Abnormal", label: "Bất thường", count: stats.abnormal },
  ];

  if (isLoading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Đang tải danh sách phiếu chỉ định cận lâm sàng...
      </div>
    );
  }

  return (
    <>
      <div className="space-y-5">
        {/* 1. 4 THẺ THỐNG KÊ NHANH */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            onClick={() => setStatusFilter("All")}
            className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between cursor-pointer hover:border-slate-300 transition-colors"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">
                Tổng phiếu chỉ định
              </p>
              <p className="text-2xl font-semibold text-slate-900 mt-1">
                {stats.total}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Toàn hệ thống</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
              <FlaskConical className="w-5 h-5" />
            </div>
          </div>

          <div
            onClick={() =>
              setStatusFilter(statusFilter === "Pending" ? "All" : "Pending")
            }
            className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between cursor-pointer hover:border-blue-300 transition-colors"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">
                Chờ tiếp nhận
              </p>
              <p className="text-2xl font-semibold text-blue-600 mt-1">
                {stats.pending}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Phiếu mới gửi tới</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div
            onClick={() =>
              setStatusFilter(
                statusFilter === "InProgress" ? "All" : "InProgress",
              )
            }
            className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between cursor-pointer hover:border-amber-300 transition-colors"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">
                Đang thực hiện
              </p>
              <p className="text-2xl font-semibold text-amber-600 mt-1">
                {stats.inProgress}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Đang chờ trả kết quả
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
          </div>

          <div
            onClick={() =>
              setStatusFilter(
                statusFilter === "Completed" ? "All" : "Completed",
              )
            }
            className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between cursor-pointer hover:border-emerald-300 transition-colors"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">
                Đã trả kết quả
              </p>
              <p className="text-2xl font-semibold text-emerald-700 mt-1">
                {stats.completed}
              </p>
              <p className="text-xs text-red-600 font-medium mt-0.5">
                {stats.abnormal > 0
                  ? `${stats.abnormal} chỉ số bất thường`
                  : "Không có bất thường"}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* 2. BẢNG DANH SÁCH PHIẾU CHỈ ĐỊNH */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          {/* Toolbar lọc & tìm kiếm */}
          <div className="p-4 border-b border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {filterTabs.map((tab) => {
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

            <div className="flex items-center gap-2 justify-end">
              <div className="relative flex-1 sm:flex-initial sm:w-72 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm mã phiếu, bệnh nhân, dịch vụ..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter("All");
                  setSearchTerm("");
                  fetchOrders(true);
                }}
                title="Làm mới danh sách"
                className="p-2 rounded-lg bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 border border-slate-200 transition-colors cursor-pointer focus:outline-none"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Nội dung bảng */}
          {filteredOrders.length === 0 ? (
            <div className="py-14 text-center text-sm text-slate-500">
              Chưa có phiếu chỉ định cận lâm sàng nào khớp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-medium text-slate-500">
                    <th className="py-3 px-5">Mã phiếu & Thời gian</th>
                    <th className="py-3 px-4">Bệnh nhân & Bác sĩ</th>
                    <th className="py-3 px-4">Dịch vụ chỉ định</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4">Kết quả tóm tắt</th>
                    <th className="py-3 px-5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <p className="font-mono font-semibold text-slate-900 text-xs">
                          #{order.id}
                        </p>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">
                          Ca: {order.appointmentId}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {formatDateTime(order.createdAt)}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">
                          {order.patientName || "Bệnh nhân"}
                        </p>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Stethoscope className="w-3 h-3 text-teal-600 shrink-0" />
                          <span>BS. {order.doctorName || "---"}</span>
                        </p>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-medium text-slate-800">
                          {order.serviceName}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {order.category} ·{" "}
                          <span className="font-mono text-slate-700">
                            {(Number(order.price) || 0).toLocaleString("vi-VN")}
                            đ
                          </span>
                        </p>
                        {order.note && (
                          <p className="text-xs text-slate-500 italic mt-1 truncate">
                            Ghi chú: {order.note}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {renderStatusBadge(order)}
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        {order.status === "Completed" ? (
                          <div className="text-xs space-y-0.5">
                            <p
                              className={`font-mono truncate ${
                                order.isAbnormal
                                  ? "text-red-700 font-semibold"
                                  : "text-slate-800"
                              }`}
                            >
                              {order.result}
                            </p>
                            {order.conclusion && (
                              <p className="text-slate-500 truncate">
                                {order.conclusion}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Chưa có kết quả
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {canProcess && order.status === "Pending" && (
                            <button
                              type="button"
                              onClick={() => handleAcceptOrder(order)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200/80 text-xs font-medium transition-colors cursor-pointer focus:outline-none"
                            >
                              <Play className="w-3 h-3" />
                              <span>Tiếp nhận</span>
                            </button>
                          )}

                          {canProcess && order.status !== "Completed" ? (
                            <button
                              type="button"
                              onClick={() => openOrderModal(order)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium shadow-sm transition-colors cursor-pointer focus:outline-none"
                            >
                              <FileCheck2 className="w-3.5 h-3.5" />
                              <span>Trả kết quả</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openOrderModal(order)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium transition-colors cursor-pointer focus:outline-none"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>
                                {canProcess ? "Xem / Sửa KQ" : "Xem kết quả"}
                              </span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* MODAL XEM / NHẬP KẾT QUẢ CẬN LÂM SÀNG (REACT PORTAL) */}
      {selectedOrder &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setSelectedOrder(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-xl overflow-hidden flex flex-col max-h-[92vh]"
            >
              {/* Header Modal */}
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
                    <FlaskConical className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Phiếu cận lâm sàng #{selectedOrder.id}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {selectedOrder.serviceName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body Modal */}
              <div className="p-6 overflow-y-auto space-y-4">
                {/* Thông tin phiếu */}
                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200/70 text-xs">
                  <div>
                    <span className="text-slate-500 flex items-center gap-1">
                      <User className="w-3 h-3" /> Bệnh nhân
                    </span>
                    <span className="font-semibold text-slate-900 mt-0.5 block">
                      {selectedOrder.patientName} ({selectedOrder.patientId})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 flex items-center gap-1">
                      <Stethoscope className="w-3 h-3" /> Bác sĩ chỉ định
                    </span>
                    <span className="font-semibold text-slate-900 mt-0.5 block">
                      BS. {selectedOrder.doctorName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Mã ca khám</span>
                    <span className="font-mono font-medium text-slate-800 mt-0.5 block">
                      #{selectedOrder.appointmentId}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Trạng thái</span>
                    <div className="mt-1">
                      {renderStatusBadge(selectedOrder)}
                    </div>
                  </div>
                  {selectedOrder.note && (
                    <div className="col-span-2 pt-2 border-t border-slate-200/70">
                      <span className="text-slate-500 block">
                        Yêu cầu / Ghi chú của bác sĩ
                      </span>
                      <span className="text-slate-800 font-medium mt-0.5 block">
                        {selectedOrder.note}
                      </span>
                    </div>
                  )}
                </div>

                {/* Khoảng tham chiếu chuẩn */}
                {selectedOrder.normalRange && (
                  <div className="p-3 rounded-lg bg-teal-50/60 border border-teal-100 text-xs">
                    <span className="font-semibold text-teal-800 flex items-center gap-1.5">
                      <ClipboardList className="w-3.5 h-3.5" />
                      Khoảng tham chiếu bình thường:
                    </span>
                    <p className="text-teal-900 font-mono mt-1">
                      {selectedOrder.normalRange}
                    </p>
                  </div>
                )}

                {/* Form nhập kết quả */}
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Chỉ số / Kết quả đo được{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      disabled={!canProcess}
                      value={resultForm.result}
                      onChange={(e) =>
                        setResultForm((p) => ({ ...p, result: e.target.value }))
                      }
                      placeholder="VD: WBC: 12.4 G/L (Tăng) | RBC: 4.5 T/L | HGB: 138 g/L"
                      className="w-full p-3 rounded-lg bg-white border border-slate-200 text-sm font-mono text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 disabled:bg-slate-50 disabled:text-slate-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Kết luận / Nhận xét chuyên môn
                    </label>
                    <textarea
                      rows={2}
                      disabled={!canProcess}
                      value={resultForm.conclusion}
                      onChange={(e) =>
                        setResultForm((p) => ({
                          ...p,
                          conclusion: e.target.value,
                        }))
                      }
                      placeholder="VD: Bạch cầu tăng nhẹ, theo dõi tình trạng viêm nhiễm..."
                      className="w-full p-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 disabled:bg-slate-50 disabled:text-slate-600"
                    />
                  </div>

                  {/* Cảnh báo bất thường */}
                  <label
                    className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                      resultForm.isAbnormal
                        ? "bg-red-50/70 border-red-200 text-red-800"
                        : "bg-slate-50 border-slate-200/80 text-slate-700"
                    } ${canProcess ? "cursor-pointer" : "opacity-80"}`}
                  >
                    <input
                      type="checkbox"
                      disabled={!canProcess}
                      checked={resultForm.isAbnormal}
                      onChange={(e) =>
                        setResultForm((p) => ({
                          ...p,
                          isAbnormal: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 rounded accent-red-600 cursor-pointer"
                    />
                    <div className="text-xs">
                      <span className="font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                        Đánh dấu kết quả có chỉ số bất thường
                      </span>
                      <span className="text-[11px] opacity-80 block mt-0.5">
                        Hiển thị nhãn cảnh báo đỏ trên hồ sơ ca khám của bác sĩ
                        và bệnh nhân.
                      </span>
                    </div>
                  </label>

                  {selectedOrder.technicianName && (
                    <p className="text-xs text-slate-500">
                      Kỹ thuật viên xử lý:{" "}
                      <strong className="text-slate-700">
                        {selectedOrder.technicianName}
                      </strong>
                      {selectedOrder.completedAt
                        ? ` · Trả lúc ${formatDateTime(selectedOrder.completedAt)}`
                        : ""}
                    </p>
                  )}
                </div>
              </div>

              {/* Footer Modal */}
              <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium transition-colors cursor-pointer focus:outline-none"
                >
                  Đóng
                </button>

                {canProcess && selectedOrder.status !== "Completed" && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleSaveResult("InProgress")}
                    className="px-4 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 focus:outline-none"
                  >
                    Lưu nháp
                  </button>
                )}

                {canProcess && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleSaveResult("Completed")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium shadow-sm transition-colors cursor-pointer disabled:opacity-60 focus:outline-none"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {isSubmitting
                        ? "Đang lưu..."
                        : selectedOrder.status === "Completed"
                          ? "Cập nhật kết quả"
                          : "Hoàn thành & Trả kết quả"}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
