import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  Stethoscope,
  Calendar,
  Clock,
  FileText,
  Save,
  Check
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

const QUICK_TIME_SLOTS = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
  '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'
];

export default function AppointmentCreate() {
  const navigate = useNavigate();
  const location = useLocation();

  const queryParams = new URLSearchParams(location.search);
  const preselectedDoctorId = queryParams.get('doctorId') || location.state?.selectedDoctorId || '';
  const preselectedPatientId = queryParams.get('patientId') || location.state?.selectedPatientId || '';

  const getTodayISO = () => {
    const d = new Date();
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().split('T')[0];
  };

  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingData, setIsFetchingData] = useState(true);

  const [formData, setFormData] = useState({
    patientId: '',
    patientName: '',
    patientGender: '',
    doctorId: '',
    doctorName: '',
    date: getTodayISO(),
    time: '08:30',
    status: 'Scheduled',
    reason: '',
    notes: ''
  });

  useEffect(() => {
    const fetchInitialData = async () => {
      setIsFetchingData(true);
      try {
        const [patientsRes, doctorsRes] = await Promise.all([
          api.get('/patients'),
          api.get('/doctors')
        ]);

        const patientsList = patientsRes.data || [];
        const doctorsList = doctorsRes.data || [];
        setPatients(patientsList);
        setDoctors(doctorsList);

        const initialDoc =
          doctorsList.find((d) => String(d.id) === String(preselectedDoctorId)) ||
          doctorsList[0];
        const initialPat =
          patientsList.find((p) => String(p.id) === String(preselectedPatientId)) ||
          patientsList[0];

        setFormData((prev) => ({
          ...prev,
          patientId: initialPat ? initialPat.id : '',
          patientName: initialPat ? initialPat.fullName : '',
          patientGender: initialPat ? (initialPat.gender || 'Chưa rõ') : '',
          doctorId: initialDoc ? initialDoc.id : '',
          doctorName: initialDoc ? initialDoc.fullName : ''
        }));
      } catch (error) {
        console.error('Lỗi tải dữ liệu:', error);
        toast.error('Không thể tải danh sách bệnh nhân và bác sĩ!');
      } finally {
        setIsFetchingData(false);
      }
    };

    fetchInitialData();
  }, [preselectedDoctorId, preselectedPatientId]);

  const handlePatientChange = (e) => {
    const selectedId = e.target.value;
    const foundPat = patients.find((p) => String(p.id) === String(selectedId));
    setFormData((prev) => ({
      ...prev,
      patientId: selectedId,
      patientName: foundPat ? foundPat.fullName : '',
      patientGender: foundPat ? (foundPat.gender || 'Chưa rõ') : ''
    }));
  };

  const handleDoctorChange = (e) => {
    const selectedId = e.target.value;
    const foundDoc = doctors.find((d) => String(d.id) === String(selectedId));
    setFormData((prev) => ({
      ...prev,
      doctorId: selectedId,
      doctorName: foundDoc ? foundDoc.fullName : ''
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.patientId || !formData.doctorId) {
      toast.error('Vui lòng chọn Bệnh nhân và Bác sĩ!');
      return;
    }

    setIsLoading(true);
    try {
      const payload = { ...formData };
      await api.post('/appointments', payload);
      toast.success('Đã đặt lịch khám thành công!');
      navigate('/appointments');
    } catch (error) {
      console.error('Lỗi khi tạo lịch hẹn:', error);
      const errorMessage = error.response?.data?.message || 'Không thể tạo lịch hẹn! Vui lòng thử lại.';
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedDoctorObj = doctors.find((d) => String(d.id) === String(formData.doctorId));

  if (isFetchingData) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center text-sm text-slate-500">
        Đang chuẩn bị biểu mẫu đặt lịch...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header điều hướng */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/appointments"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-teal-700 transition-colors"
            title="Quay lại danh sách lịch hẹn"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Đặt lịch hẹn khám mới</h1>
            <p className="text-xs text-slate-500">
              Chọn hồ sơ bệnh nhân, phân bổ bác sĩ chuyên khoa và ấn định khung giờ khám
            </p>
          </div>
        </div>

        {selectedDoctorObj && (
          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-teal-50 border border-teal-100">
            <Stethoscope className="w-3.5 h-3.5 text-teal-600" />
            <span className="text-xs font-semibold text-teal-800">
              {selectedDoctorObj.specialty || 'Đa khoa'}
            </span>
          </div>
        )}
      </div>

      {/* Form chính */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden"
      >
        {/* Phần 1: Bệnh nhân & Bác sĩ */}
        <div className="p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">Thông tin bệnh nhân và bác sĩ</h2>
            <p className="text-xs text-slate-500 mt-0.5">Các trường có dấu (*) là bắt buộc</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Hồ sơ bệnh nhân <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={formData.patientId}
                  onChange={handlePatientChange}
                  required
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors cursor-pointer"
                >
                  <option value="" disabled>-- Chọn bệnh nhân --</option>
                  {patients.map((pat) => (
                    <option key={pat.id} value={pat.id}>
                      {pat.fullName} {pat.phone ? `- (${pat.phone})` : `(#${pat.id})`}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-slate-500 mt-1.5">
                Chưa có hồ sơ?{' '}
                <Link to="/patients/create" className="text-teal-600 font-semibold hover:underline">
                  + Thêm bệnh nhân mới
                </Link>
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Bác sĩ chuyên khoa <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Stethoscope className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={formData.doctorId}
                  onChange={handleDoctorChange}
                  required
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors cursor-pointer"
                >
                  <option value="" disabled>-- Chọn bác sĩ khám --</option>
                  {doctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.fullName} — [{doc.specialty || 'Đa khoa'}]
                    </option>
                  ))}
                </select>
              </div>
              {preselectedDoctorId && (
                <p className="text-xs text-emerald-600 font-medium mt-1.5 inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>Đã tự động chọn từ danh mục Bác sĩ</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Phần 2: Thời gian khám */}
        <div className="px-6 py-5 bg-slate-50/70 border-y border-slate-100 space-y-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-teal-600" />
            <h2 className="text-sm font-semibold text-slate-900">Thời gian hẹn khám</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ngày hẹn khám <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Giờ khám cụ thể <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="time"
                  required
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-500 mb-2">
              Chọn nhanh khung giờ ca khám
            </span>
            <div className="flex flex-wrap gap-2">
              {QUICK_TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setFormData({ ...formData, time: slot })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    formData.time === slot
                      ? 'bg-teal-600 text-white border border-teal-600'
                      : 'bg-white text-slate-700 border border-slate-200 hover:border-teal-500 hover:text-teal-700'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Phần 3: Lý do khám */}
        <div className="p-6 space-y-3">
          <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <FileText className="w-4 h-4 text-teal-600" />
            <span>Lý do khám và triệu chứng ban đầu</span>
          </label>
          <textarea
            rows={3}
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            placeholder="Nhập triệu chứng của bệnh nhân hoặc yêu cầu khám..."
            className="w-full p-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/15 focus:border-teal-600 transition-colors"
          />
        </div>

        {/* Footer action bar */}
        <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <Link
            to="/appointments"
            className="px-4 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors"
          >
            Hủy bỏ
          </Link>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isLoading ? 'Đang tạo lịch...' : 'Xác nhận đặt lịch hẹn'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}