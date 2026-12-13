const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = new sqlite3.Database('./usuarios.db', (error) => {
  if (error) {
    console.error('Error al conectar con la base de datos:', error.message);
  } else {
    console.log('Conexión exitosa a SQLite');
  }
});

db.run(`
  CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    correo TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

app.get('/api/mensaje', (req, res) => {
  res.json({
    mensaje: 'API de registro de usuarios funcionando'
  });
});

app.post('/api/usuarios', async (req, res) => {
  const { nombre, correo, password } = req.body;

  if (!nombre || !correo || !password) {
    return res.status(400).json({
      mensaje: 'Todos los campos son obligatorios'
    });
  }

  try {
    const passwordCifrado = await bcrypt.hash(password, 10);
    const consulta = `
      INSERT INTO usuarios (nombre, correo, password)
      VALUES (?, ?, ?)
    `;

    db.run(consulta, [nombre, correo, passwordCifrado], function (error) {
      if (error) {
        if (error.message.includes('UNIQUE')) {
          return res.status(409).json({
            mensaje: 'El correo ya está registrado'
          });
        }
        return res.status(500).json({
          mensaje: 'Error al registrar usuario'
        });
      }

      res.status(201).json({
        mensaje: 'Usuario registrado correctamente',
        usuario: {
          id: this.lastID,
          nombre,
          correo
        }
      });
    });
  } catch (error) {
    res.status(500).json({
      mensaje: 'Error interno del servidor'
    });
  }
});

app.get('/api/usuarios', (req, res) => {
  const consulta = `
    SELECT id, nombre, correo, fecha_registro
    FROM usuarios
  `;

  db.all(consulta, [], (error, filas) => {
    if (error) {
      return res.status(500).json({
        mensaje: 'Error al consultar usuarios'
      });
    }
    res.json(filas);
  });
});

app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});
