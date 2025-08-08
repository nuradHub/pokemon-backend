const Pokemon = (sequelize, DataTypes) => {
  const Pokemon = sequelize.define('Pokemon', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false
    },
    name: {
      type: DataTypes.JSON,
      allowNull: false
    },
    type: {
      type: DataTypes.JSON, // Store as array of strings
      allowNull: false
    },
    base: {
      type: DataTypes.JSON,
      allowNull: false
    },
    image: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    timestamps: false,
    tableName: 'pokemons'
  });

  return Pokemon;
};

export default Pokemon;
