import express, { Router } from "express";
import { userRule, userRuleNotR, loginRule } from "../validation/user";
import bodyparser from "body-parser";
const { validationResult, param } = require("express-validator");
import { prisma } from "../database";

const bcrypt = require("bcrypt");
const users = Router();
users.use(express.json());
users.use(bodyparser.urlencoded({ extended: false }));
users.use(bodyparser.json());

// Registro del usuario
users.post("/api/v1/users/register", async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    let { name, last_name, email, username, password, ci, rolNum, phoneNumber } = req.body;

    // Parsear rolNum a entero ANTES del mapeo (puede venir como string)
    const rolNumInt = parseInt(rolNum) || 1;

    // Convertir rolNum a role enum
    let role = 'CIUDADANO';
    if (rolNumInt === 2) role = 'INSTITUCION';
    if (rolNumInt === 3) role = 'ADMIN';

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const userSaved = await prisma.user.create({
      data: {
        name,
        last_name,
        email,
        username,
        password: hashedPassword,
        ci,
        phoneNumber: parseInt(phoneNumber) || 0,
        rolNum: rolNumInt,
        role: role,
      },
    });

    res.status(200).json({
      id: userSaved.id,
      name: userSaved.name,
      last_name: userSaved.last_name,
      email: userSaved.email,
      username: userSaved.username,
      role: userSaved.role,
      rolNum: userSaved.rolNum,
    });
  } catch (error) {
    console.log("ERROR REGISTRO:", error);
    res.status(400).json({ error: error.message || "Error al registrar" });
  }
});

// Login del usuario
// Login del usuario (versión robusta)
users.post("/api/v1/users/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email y contraseña son requeridos" });
    }

    const validUser = await prisma.user.findUnique({ where: { email } });
    if (!validUser) {
      return res.status(400).json({ error: "El usuario no existe" });
    }

    const validPassword = await bcrypt.compare(password, validUser.password);
    if (!validPassword) {
      return res.status(400).json({ error: "La contraseña es incorrecta" });
    }

    res.status(200).json({
      message: "Login exitoso, Bienvenido",
      user: {
        id: validUser.id,
        name: validUser.name,
        last_name: validUser.last_name,
        email: validUser.email,
        username: validUser.username,
        role: validUser.role,
        rolNum: validUser.rolNum,
      },
      token: "demo-token-" + validUser.id,
    });
  } catch (error) {
    console.log("ERROR LOGIN:", error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// Solicitar restablecimiento de contraseña
users.post("/api/v1/users/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "El correo electrónico es requerido" });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Por seguridad, no revelamos si el email existe o no
      return res.status(200).json({
        message: "Si el correo existe, se ha enviado un código de restablecimiento",
      });
    }

    // Generar token aleatorio de 6 dígitos
    const resetToken = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: resetToken,
        resetPasswordExpires: expires,
      },
    });

    // En un entorno real, aquí se enviaría el email con el token
    // Para demo, devolvemos el token en la respuesta
    res.status(200).json({
      message: "Código de restablecimiento enviado a su correo electrónico",
      // ⚠️ En producción NO devolver el token, enviarlo por email
      resetToken, // Solo para fines de demostración
      expiresAt: expires,
    });
  } catch (error) {
    console.log("ERROR FORGOT PASSWORD:", error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// Restablecer contraseña con token
users.post("/api/v1/users/reset-password/:token", async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ error: "La nueva contraseña es requerida" });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "La contraseña debe tener al menos 6 caracteres" });
    }

    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: token,
        resetPasswordExpires: {
          gt: new Date(),
        },
      },
    });

    if (!user) {
      return res.status(400).json({ error: "Token inválido o expirado" });
    }

    // Hashear la nueva contraseña
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    });

    res.status(200).json({
      message: "Contraseña restablecida exitosamente",
    });
  } catch (error) {
    console.log("ERROR RESET PASSWORD:", error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

users.get("/api/v1/users", async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        last_name: true,
        email: true,
        username: true,
        role: true,
        rolNum: true,
      },
    });
    res.status(200).json(users);
  } catch (error) {
    console.error("ERROR EN GET USERS:", error.message);
    console.error("ERROR COMPLETO:", error);
    res.status(500).json({ 
      error: "Error al obtener usuarios", 
      details: error.message 
    });
  }
});

users.get(
  "/api/v1/users/:id",
  [param("id", "El id debe ser un string").exists().isString()],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const user = await User.findById(req.params.id);
      res.status(200).json(user);
    } catch (error) {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      } else {
        res.status(400).json({ message: error });
      }
    }
  }
);

users.put(
  "/api/v1/users/:id",
  async (req, res) => {
    try {
      const { name, last_name, email, username, password, ci, phoneNumber, rolNum } = req.body;

      // Parsear rolNum a entero ANTES del mapeo (puede venir como string)
      const rolNumInt = parseInt(rolNum) || 1;

      // Convertir rolNum a role enum
      let role = 'CIUDADANO';
      if (rolNumInt === 2) role = 'INSTITUCION';
      if (rolNumInt === 3) role = 'ADMIN';

      const data = {
        name,
        last_name,
        email,
        username,
        ci,
        phoneNumber: parseInt(phoneNumber) || 0,
        rolNum: rolNumInt,
        role: role,
      };

      if (password !== undefined) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        data.password = hashedPassword;
      }

      const userSaved = await prisma.user.update({
        where: { id: parseInt(req.params.id) },
        data: data,
      });

      res.status(200).json({
        id: userSaved.id,
        name: userSaved.name,
        last_name: userSaved.last_name,
        email: userSaved.email,
        username: userSaved.username,
        role: userSaved.role,
        rolNum: userSaved.rolNum,
      });
    } catch (error) {
      console.log("ERROR ACTUALIZAR USUARIO:", error);
      res.status(400).json({ error: error.message || "Error al actualizar" });
    }
  }
);

users.delete(
  "/api/v1/users/:id",
  [param("id", "El id debe ser un string").exists().isString()],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const removedRequests = await User.deleteOne({
        _id: req.params.id,
      });
      res.status(200).json(removedRequests);
    } catch (error) {
      res.status(400).json({ message: error });
    }
  }
);

export default users;
