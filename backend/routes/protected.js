const express = require("express");

const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// ---------------------------------------------------------------------------
// GET /api/profile
// A protected endpoint that returns secure mock data scoped to the
// authenticated user. Demonstrates the Bearer-token guard end to end.
// ---------------------------------------------------------------------------
router.get("/profile", authMiddleware, (req, res) => {
  return res.status(200).json({
    message: "Protected data retrieved successfully.",
    user: req.user,
    secret: {
      tip: "This payload is only visible to authenticated users.",
      serverTime: new Date().toISOString(),
      stats: {
        loginStreak: 7,
        plan: "Internship — Prodigy Infotech (Track FS)",
        widgets: ["Analytics", "Reports", "Settings"],
      },
    },
  });
});

module.exports = router;
