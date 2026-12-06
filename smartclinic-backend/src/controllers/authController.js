import jwt from "jsonwebtoken";
import { readData, writeData } from "../utils/fileHelper.js";

export const JWT_SECRET = "smartclinic_secret_key_2026";

// Sinh mã tăng dần theo tiền tố (NV_001, PT_001, BN_001)
const generateId = (list, prefix) => {
  if (!list || list.length === 0) return `${prefix}_001`;
  const numbers = list
    .filter((item) => item.id && item.id.startsWith(`${prefix}_`))
    .map((item) => {
      const parts = item.id.split("_");
      const num = parseInt(parts[1], 10);
      return isNaN(num) ? 0 : num;
    });
  const nextNumber = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
  return `${prefix}_${String(nextNumber).padStart(3, "0")}`;
};

// 1. [POST] /api/auth/login - Đăng nhập (Nhân sự & Bệnh nhân)
export const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res
        .status(400)
        .json({ message: "Vui lòng nhập đầy đủ tài khoản và mật khẩu!" });
    }

    const db = await readData();
    const users = db.users || [];

    const user = users.find(
      (u) => u.username === username && u.password === password,
    );

    if (!user) {
      return res
        .status(401)
        .json({ message: "Tài khoản hoặc mật khẩu không chính xác!" });
    }

    const tokenPayload = {
      id: user.id,
      username: user.username,
      role: user.role,
      patientId: user.patientId || null,
    };

    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: "1d" });

    res.status(200).json({
      message: "Đăng nhập thành công!",
      token,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        patientId: user.patientId || null,
      },
    });
  } catch (error) {
    console.error("Lỗi đăng nhập:", error);
    res.status(500).json({ message: "Lỗi hệ thống khi đăng nhập!" });
  }
};

// 2. [POST] /api/auth/register - Bệnh nhân tự đăng ký tài khoản
export const registerPatient = async (req, res) => {
  try {
    const {
      username,
      password,
      fullName,
      phone,
      dob = "",
      gender = "Nam",
      address = "Chưa cập nhật",
      bhytNumber = "",
      bhytRate = 0,
    } = req.body;

    if (!username || !password || !fullName || !phone) {
      return res.status(400).json({
        message:
          "Vui lòng điền đầy đủ Họ tên, Số điện thoại, Tên đăng nhập và Mật khẩu!",
      });
    }

    const db = await readData();
    if (!db.users) db.users = [];
    if (!db.patients) db.patients = [];

    const cleanUsername = username.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (!/^[a-zA-Z0-9._]{4,20}$/.test(cleanUsername)) {
      return res.status(400).json({
        message:
          "Tên đăng nhập phải từ 4–20 ký tự, chỉ gồm chữ không dấu, số, dấu chấm hoặc gạch dưới!",
      });
    }

    if (
      /\s/.test(password) ||
      !/^[\x21-\x7E]{6,50}$/.test(password) ||
      !/(?=.*[a-zA-Z])(?=.*[0-9])/.test(password)
    ) {
      return res.status(400).json({
        message:
          "Mật khẩu tối thiểu 6 ký tự, không dấu, không khoảng trắng và gồm cả chữ lẫn số!",
      });
    }

    // Kiểm tra trùng username
    const isUsernameExist = db.users.some(
      (u) => u.username.toLowerCase() === cleanUsername,
    );
    if (isUsernameExist) {
      return res
        .status(400)
        .json({ message: "Tên đăng nhập này đã được sử dụng!" });
    }

    // Kiểm tra xem SĐT đã có hồ sơ bệnh nhân tại bệnh viện chưa
    let existingPatient = db.patients.find((p) => p.phone === cleanPhone);
    let linkedPatientId = null;

    if (existingPatient) {
      // Nếu hồ sơ này đã có tài khoản rồi thì chặn đăng ký trùng
      const isPatientLinked = db.users.some(
        (u) => u.patientId === existingPatient.id,
      );
      if (isPatientLinked) {
        return res.status(400).json({
          message:
            "Số điện thoại này đã có tài khoản bệnh nhân. Vui lòng đăng nhập!",
        });
      }
      linkedPatientId = existingPatient.id;
    } else {
      // Tạo mới hồ sơ bệnh nhân
      linkedPatientId = generateId(db.patients, "BN");
      const newPatient = {
        id: linkedPatientId,
        fullName: fullName.trim(),
        dob,
        gender,
        phone: cleanPhone,
        address: address.trim() || "Chưa cập nhật",
        allergies: "",
        medicalHistory: "",
        bhytNumber: bhytNumber.trim(),
        bhytRate: Number(bhytRate) || 0,
      };
      db.patients.push(newPatient);
    }

    // Tạo tài khoản Patient liên kết với patientId
    const newUser = {
      id: generateId(db.users, "PT"),
      username: username.trim(),
      password: password.trim(),
      fullName: fullName.trim(),
      role: "Patient",
      patientId: linkedPatientId,
    };

    db.users.push(newUser);
    await writeData(db);

    const token = jwt.sign(
      {
        id: newUser.id,
        username: newUser.username,
        role: newUser.role,
        patientId: newUser.patientId,
      },
      JWT_SECRET,
      { expiresIn: "1d" },
    );

    res.status(201).json({
      message: "Đăng ký tài khoản bệnh nhân thành công!",
      token,
      user: {
        id: newUser.id,
        username: newUser.username,
        fullName: newUser.fullName,
        role: newUser.role,
        patientId: newUser.patientId,
      },
    });
  } catch (error) {
    console.error("Lỗi đăng ký bệnh nhân:", error);
    res.status(500).json({ message: "Lỗi hệ thống khi đăng ký tài khoản!" });
  }
};

// 3. [GET] /api/auth/users - Lấy danh sách tài khoản nhân sự (Chỉ Admin)
export const getUsers = async (req, res) => {
  try {
    const db = await readData();
    const users = db.users || [];

    // Ẩn trường password khi trả danh sách về Frontend
    const safeUsers = users.map(({ password, ...rest }) => rest);
    res.status(200).json(safeUsers);
  } catch (error) {
    res.status(500).json({ message: "Lỗi khi tải danh sách tài khoản!" });
  }
};

// 4. [POST] /api/auth/users - Admin cấp tài khoản nhân viên mới
export const createUser = async (req, res) => {
  try {
    const { username, password, fullName, role } = req.body;

    if (!username || !password || !fullName || !role) {
      return res
        .status(400)
        .json({ message: "Vui lòng điền đầy đủ thông tin tài khoản!" });
    }

    const db = await readData();
    if (!db.users) db.users = [];

    const isExist = db.users.some(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase(),
    );
    if (isExist) {
      return res
        .status(400)
        .json({ message: "Tên đăng nhập này đã tồn tại trong hệ thống!" });
    }

    const newUser = {
      id: generateId(db.users, "NV"),
      username: username.trim(),
      password: password.trim(),
      fullName: fullName.trim(),
      role,
    };

    db.users.push(newUser);
    await writeData(db);

    const { password: _, ...safeNewUser } = newUser;
    res.status(201).json(safeNewUser);
  } catch (error) {
    console.error("Lỗi tạo tài khoản:", error);
    res.status(500).json({ message: "Lỗi hệ thống khi cấp tài khoản!" });
  }
};

// 5. [DELETE] /api/auth/users/:id - Admin thu hồi / xóa tài khoản
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user && req.user.id === id) {
      return res.status(400).json({
        message:
          "Bạn không thể tự xóa tài khoản đang đăng nhập của chính mình!",
      });
    }

    const db = await readData();
    const index = (db.users || []).findIndex((u) => u.id === id);

    if (index === -1) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy tài khoản cần xóa!" });
    }

    db.users.splice(index, 1);
    await writeData(db);

    res.status(200).json({ message: "Đã thu hồi tài khoản thành công!" });
  } catch (error) {
    res.status(500).json({ message: "Lỗi hệ thống khi xóa tài khoản!" });
  }
};

// 6. [PUT] /api/auth/users/:id - Admin cập nhật thông tin / đặt lại mật khẩu tài khoản
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { username, password, fullName, role } = req.body;

    const db = await readData();
    const index = (db.users || []).findIndex((u) => u.id === id);

    if (index === -1) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy tài khoản cần sửa!" });
    }

    if (username) {
      const isDuplicate = db.users.some(
        (u) =>
          u.username.toLowerCase() === username.trim().toLowerCase() &&
          u.id !== id,
      );
      if (isDuplicate) {
        return res
          .status(400)
          .json({ message: "Tên đăng nhập này đã thuộc về một nhân sự khác!" });
      }
    }

    if (req.user && req.user.id === id && role && role !== "Admin") {
      return res.status(400).json({
        message: "Bạn không thể tự hạ quyền Quản trị viên của chính mình!",
      });
    }

    db.users[index] = {
      ...db.users[index],
      fullName: fullName ? fullName.trim() : db.users[index].fullName,
      username: username ? username.trim() : db.users[index].username,
      role: role || db.users[index].role,
      password:
        password && password.trim() !== ""
          ? password.trim()
          : db.users[index].password,
    };

    await writeData(db);

    const { password: _, ...safeUpdatedUser } = db.users[index];
    res.status(200).json(safeUpdatedUser);
  } catch (error) {
    console.error("Lỗi cập nhật tài khoản:", error);
    res.status(500).json({ message: "Lỗi hệ thống khi cập nhật tài khoản!" });
  }
};
