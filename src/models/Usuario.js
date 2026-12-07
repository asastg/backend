import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  nombre: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  rol: { type: String, required: true },
  activo: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model('Usuario', schema);
