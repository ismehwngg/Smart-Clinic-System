import { readData, writeData } from "../utils/fileHelper.js";

const generateId = (list, prefix) => {
  if (!list || list.length === 0) return `${prefix}_001`;
  const numbers = list
    .filter((item) => item.id && item.id.startsWith(`${prefix}_`))
    .map((item) => {
      const num = parseInt(item.id.split("_")[1], 10);
      return isNaN(num) ? 0 : num;
    });
  const nextNumber = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
  return `${prefix}_${String(nextNumber).padStart(3, "0")}`;
};

// 1. [GET] /api/medicines - Lấy danh sách thuốc (kèm tìm kiếm & lọc cảnh báo)
export const getMedicines = async (req, res) => {
  try {
    const db = await readData();
    let medicines = db.medicines || [];
    const { search, filter } = req.query;

    if (search) {
      const keyword = search.toLowerCase();
      medicines = medicines.filter(
        (m) =>
          (m.name || "").toLowerCase().includes(keyword) ||
          (m.category || "").toLowerCase().includes(keyword) ||
          (m.batchNumber || "").toLowerCase().includes(keyword) ||
          String(m.id || "")
            .toLowerCase()
            .includes(keyword),
      );
    }

    if (filter === "lowStock") {
      medicines = medicines.filter(
        (m) => (Number(m.stock) || 0) <= (Number(m.minStock) || 0),
      );
    } else if (filter === "expiringSoon") {
      const now = new Date();
      const thirtyDaysLater = new Date();
      thirtyDaysLater.setDate(now.getDate() + 30);

      medicines = medicines.filter((m) => {
        if (!m.expiryDate) return false;
        const exp = new Date(m.expiryDate);
        return exp <= thirtyDaysLater;
      });
    }

    res.status(200).json(medicines);
  } catch (error) {
    res.status(500).json({ message: "Lỗi khi tải danh sách kho thuốc!" });
  }
};

// 2. [GET] /api/medicines/logs - Lấy lịch sử Xuất / Nhập kho
export const getStockLogs = async (req, res) => {
  try {
    const db = await readData();
    const logs = (db.stockLogs || []).sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    );
    res.status(200).json(logs);
  } catch (error) {
    res.status(500).json({ message: "Lỗi khi tải lịch sử xuất nhập kho!" });
  }
};

// 3. [POST] /api/medicines - Thêm đầu thuốc mới vào kho
export const createMedicine = async (req, res) => {
  try {
    const {
      name,
      unit = "Viên",
      price = 0,
      category = "Khác",
      stock = 0,
      minStock = 20,
      batchNumber = "",
      expiryDate = "",
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Vui lòng nhập tên thuốc!" });
    }

    const db = await readData();
    if (!db.medicines) db.medicines = [];
    if (!db.stockLogs) db.stockLogs = [];

    const isDuplicate = db.medicines.some(
      (m) => m.name.toLowerCase() === name.trim().toLowerCase(),
    );
    if (isDuplicate) {
      return res
        .status(400)
        .json({ message: "Tên thuốc này đã có trong kho!" });
    }

    const newMedicine = {
      id: generateId(db.medicines, "MED"),
      name: name.trim(),
      unit: unit.trim(),
      price: Number(price) || 0,
      category: category.trim(),
      stock: Math.max(0, Number(stock) || 0),
      minStock: Math.max(0, Number(minStock) || 0),
      batchNumber: batchNumber.trim().toUpperCase(),
      expiryDate,
    };

    db.medicines.push(newMedicine);

    // Nếu có tồn kho ban đầu > 0 thì ghi nhận phiếu nhập đầu kỳ
    if (newMedicine.stock > 0) {
      db.stockLogs.push({
        id: generateId(db.stockLogs, "LOG"),
        medicineId: newMedicine.id,
        medicineName: newMedicine.name,
        type: "IN",
        quantity: newMedicine.stock,
        note: `Khởi tạo danh mục thuốc (Lô: ${newMedicine.batchNumber || "N/A"})`,
        createdBy: req.user?.fullName || req.user?.username || "Admin",
        createdAt: new Date().toISOString(),
      });
    }

    await writeData(db);
    res.status(201).json(newMedicine);
  } catch (error) {
    console.error("Lỗi thêm thuốc:", error);
    res.status(500).json({ message: "Lỗi hệ thống khi thêm thuốc mới!" });
  }
};

// 4. [PUT] /api/medicines/:id - Cập nhật thông tin thuốc
export const updateMedicine = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, unit, price, category, minStock, batchNumber, expiryDate } =
      req.body;

    const db = await readData();
    const index = (db.medicines || []).findIndex(
      (m) => String(m.id) === String(id),
    );

    if (index === -1) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy thuốc cần cập nhật!" });
    }

    const current = db.medicines[index];
    db.medicines[index] = {
      ...current,
      name: name ? name.trim() : current.name,
      unit: unit ? unit.trim() : current.unit,
      price: price !== undefined ? Number(price) || 0 : current.price,
      category: category !== undefined ? category.trim() : current.category,
      minStock:
        minStock !== undefined
          ? Math.max(0, Number(minStock) || 0)
          : current.minStock,
      batchNumber:
        batchNumber !== undefined
          ? batchNumber.trim().toUpperCase()
          : current.batchNumber,
      expiryDate: expiryDate !== undefined ? expiryDate : current.expiryDate,
    };

    await writeData(db);
    res.status(200).json(db.medicines[index]);
  } catch (error) {
    res.status(500).json({ message: "Lỗi khi cập nhật thông tin thuốc!" });
  }
};

// 5. [POST] /api/medicines/:id/import - Nhập thêm lô hàng vào kho
export const importMedicineStock = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, batchNumber, expiryDate, note } = req.body;

    const addQty = Number(quantity);
    if (!addQty || addQty <= 0) {
      return res
        .status(400)
        .json({ message: "Số lượng nhập kho phải lớn hơn 0!" });
    }

    const db = await readData();
    if (!db.stockLogs) db.stockLogs = [];

    const index = (db.medicines || []).findIndex(
      (m) => String(m.id) === String(id),
    );
    if (index === -1) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy thuốc trong kho!" });
    }

    const med = db.medicines[index];
    med.stock = (Number(med.stock) || 0) + addQty;
    if (batchNumber && batchNumber.trim()) {
      med.batchNumber = batchNumber.trim().toUpperCase();
    }
    if (expiryDate) {
      med.expiryDate = expiryDate;
    }

    const logEntry = {
      id: generateId(db.stockLogs, "LOG"),
      medicineId: med.id,
      medicineName: med.name,
      type: "IN",
      quantity: addQty,
      note: note?.trim() || `Nhập thêm lô ${med.batchNumber || "mới"}`,
      createdBy: req.user?.fullName || req.user?.username || "Nhân sự kho",
      createdAt: new Date().toISOString(),
    };

    db.stockLogs.push(logEntry);
    await writeData(db);

    res.status(200).json({
      message: `Đã nhập thêm ${addQty} ${med.unit} ${med.name}`,
      medicine: med,
      log: logEntry,
    });
  } catch (error) {
    console.error("Lỗi nhập kho:", error);
    res.status(500).json({ message: "Lỗi hệ thống khi nhập kho!" });
  }
};

// 6. [DELETE] /api/medicines/:id - Xóa thuốc khỏi danh mục
export const deleteMedicine = async (req, res) => {
  try {
    const { id } = req.params;
    const db = await readData();
    const index = (db.medicines || []).findIndex(
      (m) => String(m.id) === String(id),
    );

    if (index === -1) {
      return res.status(404).json({ message: "Không tìm thấy thuốc cần xóa!" });
    }

    db.medicines.splice(index, 1);
    await writeData(db);

    res.status(200).json({ message: "Đã xóa thuốc khỏi kho!" });
  } catch (error) {
    res.status(500).json({ message: "Lỗi khi xóa thuốc!" });
  }
};
