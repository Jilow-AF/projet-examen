const express = require('express');
const path = require('path');
const app = express();

// Moteur de template EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'page'));

// Middlewares
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'publique')));

// Routes
const tacheRoute = require('./route/tache_route');
app.use('/', tacheRoute);

// Lancer le serveur
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Serveur lancé sur http://localhost:${PORT}`);
});