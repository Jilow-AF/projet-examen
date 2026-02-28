const mysql = require('mysql2');

const connexion = mysql.createConnection({
    host: 'localhost',
    user: 'root',   
    password: '',     
    database: 'Projet_Examen'
});

connexion.connect((err) => {
    if (err) {
        console.error('Erreur de connexion MySQL :', err.message);
    } else {
        console.log('Connecté à MySQL !');
    }
});


module.exports = connexion;
