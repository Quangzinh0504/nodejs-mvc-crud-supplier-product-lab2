// routes/auth.js
const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");


const router = express.Router();

// 📌 Đăng ký
router.post("/register", async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = new User({ username, password });
    await user.save();
    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 📌 Đăng nhập (trả JWT lưu trong cookie)
router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username });

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  // Tạo JWT
  const token = jwt.sign(
    { id: user._id, username: user.username },
    process.env.JWT_SECRET || "secret",
    { expiresIn: "1h" }
  );

  // Lưu JWT vào cookie
  res.cookie("token", token, {
    httpOnly: true,
    secure: false, // ⚠️ set true khi deploy HTTPS
    sameSite: "strict",
    maxAge: 60 * 60 * 1000, // 1 giờ
  });

  res.json({ message: "Login successful" });
});

// 📌 Đăng xuất (xóa cookie)
router.post("/logout", (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Logged out successfully" });
});

// 📌 Middleware xác thực JWT
function authMiddleware(req, res, next) {
  const token = req.cookies.token;
  if (!token) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }
}

// 📌 Route test private
router.get("/profile", authMiddleware, (req, res) => {
  res.json({
    message: "Welcome to your profile",
    user: req.user,
  });
});

module.exports = router;
