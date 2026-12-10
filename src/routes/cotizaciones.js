import { Router } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import Cotizacion from '../models/Cotizacion.js';
import Tarea from '../models/Tarea.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';
import { verifyToken } from '../middlewares/auth.js';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos PDF'), false);
    }
  },
});

const r = Router();

r.get('/', verifyToken, asyncHandler(async (req, res) => {
  const q = req.query.oppId ? { oppId: req.query.oppId } : {};
  res.json(await Cotizacion.find(q).sort({ version: -1 }));
}));

r.post('/', verifyToken, upload.single('archivo'), asyncHandler(async (req, res) => {
  const { oppId, referencia, fecha, vigente, seguimiento } = req.body;
  if (!oppId || !referencia || !fecha) {
    return res.status(400).json({ error: 'Faltan campos obligatorios (oppId, referencia, fecha)' });
  }

  let pdfUrl = '';
  let archivoInfo = null;

  if (req.file) {
    archivoInfo = {
      nombre: req.file.originalname,
      sizeKb: Math.round(req.file.size / 1024),
    };

    try {
      pdfUrl = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: 'cotizaciones',
            resource_type: 'auto',
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result.secure_url);
          }
        );
        uploadStream.end(req.file.buffer);
      });
    } catch (err) {
      console.error('Error subiendo a Cloudinary:', err);
      return res.status(500).json({ error: 'Error al subir el archivo PDF a Cloudinary' });
    }
  }

  const misma = await Cotizacion.find({ oppId, referencia });
  const version = misma.length ? Math.max(...misma.map(c => c.version)) + 1 : 1;
  await Cotizacion.updateMany({ oppId, referencia }, { vigente: false });

  const nuevaCotizacion = await Cotizacion.create({
    oppId,
    referencia,
    version,
    fecha,
    archivo: archivoInfo,
    pdfUrl,
    vigente: vigente === 'false' ? false : true,
  });

  // Tarea de seguimiento automática si se solicita
  if (seguimiento === 'true') {
    const fechaT = new Date();
    fechaT.setDate(fechaT.getDate() + 5);
    const fechaLimite = fechaT.toISOString().split('T')[0];
    await Tarea.create({
      oppId,
      actividad: `Seguimiento a cotización ${referencia} v${version}`,
      responsable: req.usuario?.nombre || 'Responsable',
      fechaLimite,
      estado: 'Pendiente'
    });
  }

  res.status(201).json(nuevaCotizacion);
}));

r.put('/:id', verifyToken, asyncHandler(async (req, res) => {
  res.json(await Cotizacion.findByIdAndUpdate(req.params.id, req.body, { new: true }));
}));

export default r;
