import express, { Router } from "express";
import User from "../models/user";
import Worker from "../models/worker";
import { userRule, userRuleNotR, loginRule } from "../validation/user";
import bodyparser from "body-parser";
const { validationResult, param } = require("express-validator");
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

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

    // Convertir rolNum a role enum
    let role = 'CIUDADANO';
    if (rolNum === 2 || rolNum === '2') role = 'INSTITUCION';
    if (rolNum === 3 || rolNum === '3') role = 'ADMIN';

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
        rolNum: parseInt(rolNum) || 1,
        role: role,  // ← ESTO ES LO QUE FALTABA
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

users.get("/api/v1/users", async (req, res) => {
  try {
    const user =  await prisma.user.findMany();
    res.status(200).json(user);
  } catch (error) {
    res.status(400).json({ message: error });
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
  [param("id").exists().withMessage("EL id es requerido").isString()].concat(
    userRuleNotR
  ),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, lastName, email, password, ci, phoneNumber } = req.body;

      if (name !== undefined) {
        await User.findOneAndUpdate(
          {
            _id: req.params.id,
          },
          { name: name }
        );
      }
      if (lastName !== undefined) {
        await User.findOneAndUpdate(
          {
            _id: req.params.id,
          },
          { lastName: lastName }
        );
      }
      if (password !== undefined) {
        const salt = await bcrypt.genSalt(10);
        const pass = await bcrypt.hash(password, salt);

        await User.findOneAndUpdate(
          {
            _id: req.params.id,
          },
          { password: pass }
        );
      }
      if (ci !== undefined) {
        await User.findOneAndUpdate(
          {
            _id: req.params.id,
          },
          { ci: ci }
        );
      }
      if (phoneNumber !== undefined) {
        await User.findOneAndUpdate(
          {
            _id: req.params.id,
          },
          { phoneNumber: phoneNumber }
        );
      }

      res.status(200).json(await User.findById(req.params.id));
    } catch (error) {
      res.status(400).json({ message: error });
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
