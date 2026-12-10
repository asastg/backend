import jwt from 'jsonwebtoken';

export const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de autenticación no proporcionado o inválido' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, rol, ... }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token expirado o inválido' });
  }
};

export const isGerente = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'No autenticado' });
  }
  // Permite gerentes y admin (gerente_general, gerente_comercial, admin)
  const rolesPermitidos = ['gerente_general', 'gerente_comercial', 'admin'];
  if (!rolesPermitidos.includes(req.user.rol)) {
    return res.status(403).json({ error: 'Acceso denegado. Se requiere rol de gerencia o administración.' });
  }
  next();
};
