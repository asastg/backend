import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Usuario from './src/models/Usuario.js';

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('No se encontró MONGODB_URI en el archivo .env');
  process.exit(1);
}

async function runSeedUsers() {
  try {
    console.log('[seedUsers] Conectando a MongoDB Atlas...');
    await mongoose.connect(uri);
    console.log('[seedUsers] Conectado. Limpiando ÚNICAMENTE la colección de usuarios...');

    await Usuario.deleteMany({});
    console.log('[seedUsers] Colección de usuarios limpiada.');

    const defaultPlainPassword = process.env.SEED_DEFAULT_PASSWORD || 'FpMAe9ITBX';
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(defaultPlainPassword, salt);

    console.log('[seedUsers] Insertando usuarios iniciales con contraseña hasheada...');
    const usuariosData = [
      { nombre: 'Daniela Gómez', email: 'daniela@proastec.co', password: hashedPassword, rol: 'asistente' },
      { nombre: 'Carlos Mendoza', email: 'carlos@proastec.co', password: hashedPassword, rol: 'gerente_general' },
      { nombre: 'Laura Restrepo', email: 'laura@proastec.co', password: hashedPassword, rol: 'gerente_comercial' },
      { nombre: 'Juan Ruiz', email: 'juan@proastec.co', password: hashedPassword, rol: 'admin' },
      { nombre: 'Pedro Pardo', email: 'pedro@proastec.co', password: hashedPassword, rol: 'asistente' },
      { nombre: 'Marcela Torres', email: 'marcela@proastec.co', password: hashedPassword, rol: 'consulta' },
    ];

    await Usuario.insertMany(usuariosData);
    console.log('[seedUsers] ¡Usuarios poblados exitosamente con contraseñas hasheadas!');
    process.exit(0);
  } catch (err) {
    console.error('[seedUsers] Error ejecutando seed de usuarios:', err);
    process.exit(1);
  }
}

runSeedUsers();
