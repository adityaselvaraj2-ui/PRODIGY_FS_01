const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const supabase = require("../config/supabaseClient");

const router = express.Router();

const SALT_ROUNDS = 10;
const TOKEN_EXPIRY = "1h";

// Basic email shape validation (defense-in-depth alongside frontend validation).
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: TOKEN_EXPIRY }
  );
}

// ---------------------------------------------------------------------------
// POST /api/auth/register
// Hashes the password with bcrypt (work factor 10) and stores the user.
// ---------------------------------------------------------------------------
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email and password are all required." });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters long." });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Reject duplicate registrations up front for a clean 409 response.
    const { data: existingUser, error: lookupError } = await supabase
      .from("users")
      .select("id")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (lookupError) {
      console.error("Supabase lookup error:", lookupError);
      return res.status(500).json({ message: "Database error during registration." });
    }

    if (existingUser) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    const passwordHash = await bcrypt.hash(password, salt);

    const { data: createdUser, error: insertError } = await supabase
      .from("users")
      .insert([
        {
          name: name.trim(),
          email: normalizedEmail,
          password_hash: passwordHash,
        },
      ])
      .select("id, name, email, created_at")
      .single();

    if (insertError) {
      // Postgres unique-violation code, in case of a race past the lookup above.
      if (insertError.code === "23505") {
        return res
          .status(409)
          .json({ message: "An account with this email already exists." });
      }
      console.error("Supabase insert error:", insertError);
      return res.status(500).json({ message: "Database error during registration." });
    }

    const token = signToken(createdUser);

    return res.status(201).json({
      message: "Registration successful.",
      token,
      user: {
        id: createdUser.id,
        name: createdUser.name,
        email: createdUser.email,
      },
    });
  } catch (err) {
    console.error("Register error:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
});

// ---------------------------------------------------------------------------
// POST /api/auth/login
// Verifies the bcrypt hash and issues a signed JWT valid for 1 hour.
// ---------------------------------------------------------------------------
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const { data: user, error: lookupError } = await supabase
      .from("users")
      .select("id, name, email, password_hash")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (lookupError) {
      console.error("Supabase lookup error:", lookupError);
      return res.status(500).json({ message: "Database error during login." });
    }

    // Use an identical message for "no user" and "bad password" to avoid
    // leaking which emails are registered.
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = signToken(user);

    return res.status(200).json({
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
});

module.exports = router;
