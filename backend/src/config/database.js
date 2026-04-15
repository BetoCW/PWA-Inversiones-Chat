import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/finai';
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[MongoDB] Conectado: ${conn.connection.host}`);
  } catch (err) {
    console.error('[MongoDB] Error de conexion:', err.message);
    console.warn('[MongoDB] Continuando sin base de datos (modo degradado)...');
  }
};

export default connectDB;
