import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Usuario from '../models/Usuario.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';
import { verifyToken, isGerente } from '../middlewares/auth.js';

const r = Router();

r.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Correo y contraseña requeridos' });
  }
  const usuario = await Usuario.findOne({ email: email.toLowerCase().trim() });
  if (!usuario) {
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }
  const isMatch = await bcrypt.compare(password, usuario.password);
  if (!isMatch) {
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }

  const token = jwt.sign(
    { id: usuario._id, rol: usuario.rol, email: usuario.email },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  res.json({
    token,
    id: usuario._id,
    nombre: usuario.nombre,
    email: usuario.email,
    rol: usuario.rol
  });
}));

r.get('/', verifyToken, asyncHandler(async (_req, res) => {
  const items = await Usuario.find().select('-password').sort({ nombre: 1 });
  res.json(items);
}));

r.post('/', verifyToken, isGerente, asyncHandler(async (req, res) => {
  const { nombre, email, password, rol, activo } = req.body;
  if (!nombre || !email) {
    return res.status(400).json({ error: 'Nombre y correo son requeridos' });
  }
  const plainPassword = password || process.env.SEED_DEFAULT_PASSWORD || 'FpMAe9ITBX';
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(plainPassword, salt);

  const item = await Usuario.create({
    nombre,
    email: email.toLowerCase().trim(),
    password: hashedPassword,
    rol: rol || 'asistente',
    activo: activo !== undefined ? activo : true
  });

  const itemObj = item.toObject();
  delete itemObj.password;
  res.status(201).json(itemObj);
}));

r.put('/:id', verifyToken, isGerente, asyncHandler(async (req, res) => {
  const updateData = { ...req.body };
  if (updateData.email) {
    updateData.email = updateData.email.toLowerCase().trim();
  }
  if (updateData.password) {
    const salt = await bcrypt.genSalt(10);
    updateData.password = await bcrypt.hash(updateData.password, salt);
  } else {
    delete updateData.password;
  }

  const item = await Usuario.findByIdAndUpdate(req.params.id, updateData, { new: true }).select('-password');
  res.json(item);
}));

r.delete('/:id', verifyToken, isGerente, asyncHandler(async (req, res) => {
  await Usuario.findByIdAndDelete(req.params.id);
  res.status(204).end();
}));

export default r;
