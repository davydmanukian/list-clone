import express from "express";
import pg from "pg";
import bcrypt from "bcrypt";
import session from "express-session";

const pool = new pg.Pool({
  database: "marketplace",
});

function validateRegister(req, res, next) {
  const { name, email, password } = req.body ?? {};

  if (
    !name ||
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Invalid name",
    });
  }

  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({
      message: "Invalid password",
    });
  }

  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 254
  ) {
    return res.status(400).json({
      message: "Invalid email",
    });
  }

  req.body.name = name.trim();

  next();
}

function validateLogin(req, res, next) {
  const { email, password } = req.body ?? {};

  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({
      message: "Invalid password",
    });
  }

  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    email.length > 254
  ) {
    return res.status(400).json({
      message: "Invalid email",
    });
  }

  req.body.email = email.trim();

  next();
}

function isAuthtenticated(req, res, next) {
    if(!req.session.userId) {
        return res.status(401).json({
            message:"Not authtenticated"
        })
    }
    next();
}

const app = express();

app.use(express.json());

app.use(
  session({
    secret: "marketplace-development-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
    },
  }),
);


app.post(
  "/api/auth/register",
  validateRegister,
  async (req, res) => {
    try {
      const { name, email, password } = req.body;

      const user = await pool.query(
        "SELECT id FROM users WHERE email = $1",
        [email],
      );

      if (user.rows.length) {
        return res.status(409).json({
          message: "Email already registered",
        });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const result = await pool.query(
        `INSERT INTO users (name, email, password_hash)
        VALUES ($1, $2, $3)
        RETURNING id, name, email`,
        [name, email, passwordHash],
      );

      res.status(201).json({
        message: "User registered successfully",
        user: result.rows[0],
      });
    } catch (error) {
      console.error(error);

      res.status(500).json({
        message: "Internal server error",
      });
    }
  },
);

app.post(
  "/api/auth/login",
  validateLogin,
  async (req, res) => {
    const { email, password } = req.body;

    const result = await pool.query(
      `SELECT id, name, email, password_hash 
     FROM users
     WHERE email = $1`,
      [email.trim()],
    );

    if (!result.rows.length) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const user = result.rows[0];

    const isPasswordTrue = await bcrypt.compare(
      password,
      user.password_hash,
    );

    if (!isPasswordTrue) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    req.session.userId = user.id;

    return res.status(200).json({
      message: "successfully logged in",
    });
    //   console.log(user);
  },
);

app.get("/api/auth/me", isAuthtenticated, async (req, res) => {
  console.log(req.session);

  const result = await pool.query(
    `SELECT id, name, email FROM users
     WHERE id = $1`,
     [req.session.userId]
  )

  if (!result.rows.length) {
    return res.status(401).json({
      message: "not authenticated",
    });
  }

  const user = result.rows[0];

  res.json({
    user: {
        id: user.id,
        name: user.name,
        email: user.email
    }
  });
});

app.post("/api/auth/logout", (req, res) => {
  req.session.destroy((error) => {
    if(error) {
        return res.status(500).json({
            message: "internal server error"
        })
    }

    res.clearCookie("connect.sid")

    res.status(200).json({
        message: "Successfully logged out"
    })
  });
});

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
