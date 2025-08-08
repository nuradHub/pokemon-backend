# Models

Place your Sequelize model definitions here.  
Each model should be in its own file, e.g. `User.js`, `Pokemon.js`.

Example model file structure:
```js
// Pokemon.js
export default (sequelize, DataTypes) => {
  const Pokemon = sequelize.define('Pokemon', {
    // define attributes here
  });
  return Pokemon;
};
```
