import { Sequelize } from 'sequelize';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Setup Sequelize with SQLite
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, '../database.sqlite')
});

// Import all models in this folder
const models = {};
const modelFiles = fs.readdirSync(__dirname).filter(file => file.endsWith('.js') && file !== 'index.js');

for (const file of modelFiles) {
  const modelModule = await import(pathToFileURL(path.join(__dirname, file)).href);
  const model = modelModule.default
    ? modelModule.default(sequelize, Sequelize.DataTypes)
    : modelModule(sequelize, Sequelize.DataTypes);
  models[model.name] = model;
}

export { sequelize };
export default models;
