const mysql = require('mysql2');

const connexion = mysql.createConnection({
    host: 'localhost',
    user: 'root',     // ← ton utilisateur MySQL
    password: '301851',     // ← ton mot de passe (laisse vide si tu n'en as pas)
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