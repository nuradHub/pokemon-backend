import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import cors from 'cors';
import models, { sequelize } from './models/index.js';

const app = express();
const port = process.env.PORT || 3000;

// Fix __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Handle possible database corruption
async function safeSyncAndSeed() {
  try {
    await sequelize.sync();
    console.log('Database & tables synced!');

    const count = await models.Pokemon.count();
    if (count === 0) {
      const { default: defaultPokemon } = await import('./defaultPokemon/DefaultPokemon.js');
      await models.Pokemon.bulkCreate(defaultPokemon);
      console.log('Default Pokémon loaded into database.');
    }
  } catch (err) {
    if (err.name === 'SequelizeDatabaseError' && String(err.message).includes('SQLITE_CORRUPT')) {
      console.error('Database is corrupt. Deleting and recreating...');
      try {
        const dbPath = path.join(__dirname, 'database.sqlite');
        if (fs.existsSync(dbPath)) {
          fs.unlinkSync(dbPath);
          console.log('Corrupted database.sqlite deleted.');
        } else {
          console.log('database.sqlite file not found, nothing to delete.');
        }
        await sequelize.sync({ force: true });
        const { default: defaultPokemon } = await import('./defaultPokemon/DefaultPokemon.js');
        await models.Pokemon.bulkCreate(defaultPokemon);
        console.log('Database recreated and default Pokémon loaded.');
      } catch (cleanupErr) {
        console.error('Failed to recover from database corruption:', cleanupErr);
        process.exit(1);
      }
    } else {
      throw err;
    }
  }
}

await safeSyncAndSeed();

// Test DB connection
(async () => {
  try {
    await sequelize.authenticate();
    console.log('SQLite connection has been established successfully.');
  } catch (error) {
    console.error('Unable to connect to the SQLite database:', error);
  }
})();

// Middleware
app.use(cors());
app.use(express.json());

// Serve images statically from the images folder
app.use('/images', express.static(path.join(__dirname, 'images')));

// List all images
app.get('/images', (_req, res) => {
  const imagesDir = path.join(__dirname, 'images');
  fs.readdir(imagesDir, (err, files) => {
    if (err) {
      return res.status(500).json({ error: 'Unable to read images directory' });
    }
    const imageFiles = files.filter(file =>
      /\.(png|jpg|jpeg|gif|svg)$/i.test(file)
    );
    res.json(imageFiles);
  });
});

// API routes
app.get('/api/', (req, res) => {
  void req;
  res.json({ message: 'Welcome to the Pokemon API!' });
});

app.get('/api/pokemon', async (_req, res) => {
  try {
    const pokemons = await models.Pokemon.findAll();
    const pokemonsWithImageUrl = pokemons.map(pokemon => {
      const p = pokemon.toJSON();
      if (p.image && p.image.startsWith('images/')) {
        p.image = '/' + p.image;
      }
      return p;
    });
    res.json(pokemonsWithImageUrl);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/pokemon/type/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const pokemons = await models.Pokemon.findAll();
    const filtered = pokemons.filter(pokemon =>
      Array.isArray(pokemon.type) &&
      pokemon.type.some(t => t.toLowerCase() === type.toLowerCase())
    ).map(pokemon => {
      const p = pokemon.toJSON();
      if (p.image && p.image.startsWith('images/')) {
        p.image = '/' + p.image;
      }
      return p;
    });
    res.json(filtered);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/reset-pokemon', async (_req, res) => {
  try {
    await models.Pokemon.destroy({ where: {} });
    const { default: defaultPokemon } = await import('./defaultPokemon/DefaultPokemon.js');
    await models.Pokemon.bulkCreate(defaultPokemon);
    const pokemonsWithImageUrl = defaultPokemon.map(p => ({
      ...p,
      image: p.image && p.image.startsWith('images/') ? '/' + p.image : p.image
    }));
    res.json(pokemonsWithImageUrl);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/ascend-pokemon', async (_req, res) => {
  try {
    const pokemons = await models.Pokemon.findAll({ order: [['id', 'ASC']] });
    const pokemonsWithImageUrl = pokemons.map(pokemon => {
      const p = pokemon.toJSON();
      if (p.image && p.image.startsWith('images/')) {
        p.image = '/' + p.image;
      }
      return p;
    });
    res.json(pokemonsWithImageUrl);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/descend-pokemon', async (_req, res) => {
  try {
    const pokemons = await models.Pokemon.findAll({ order: [['id', 'DESC']] });
    const pokemonsWithImageUrl = pokemons.map(pokemon => {
      const p = pokemon.toJSON();
      if (p.image && p.image.startsWith('images/')) {
        p.image = '/' + p.image;
      }
      return p;
    });
    res.json(pokemonsWithImageUrl);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ===== API 404 Handler (only for /api routes) ===== */
app.all(/^\/api\/.*/, (_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

/* ===== Serve Frontend from dist folder ===== */
app.use(express.static(path.join(__dirname, 'dist')));
app.get(/^\/(?!api\/).*/, (_req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

/* ===== Start server once ===== */
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something broke!' });
});
