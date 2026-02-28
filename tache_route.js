const express = require('express');
const router = express.Router();
const db = require('../config/db');

const labelStatut = {
    'a faire': 'à faire',
    'en cours': 'en cours',
    'termine': 'terminée'
};

// Le statut suivant lors d'un clic
const prochainStatut = {
    'a faire': 'en cours',
    'en cours': 'termine'
};

// Ajoute des infos utiles à chaque tâche
function enrichir(taches) {
    const today = new Date().toISOString().split('T')[0];
    return taches.map(t => ({
        ...t,
        statutLabel: labelStatut[t.statut] || t.statut,
        dateLimiteStr: t.date_limite ? t.date_limite.toISOString().split('T')[0] : '',
        enRetard: t.statut !== 'termine' && t.date_limite && t.date_limite.toISOString().split('T')[0] < today
    }));
}

// ── PAGE PRINCIPALE ──
router.get('/', (req, res) => {
    const { recherche, statut, priorite } = req.query;

    let sql = 'SELECT * FROM tache WHERE 1=1';
    const params = [];

    if (recherche) {
        sql += ' AND (titre LIKE ? OR description LIKE ?)';
        params.push(`%${recherche}%`, `%${recherche}%`);
    }
    if (statut) {
        sql += ' AND statut = ?';
        params.push(statut);
    }
    if (priorite) {
        sql += ' AND priorite = ?';
        params.push(priorite);
    }

    sql += ' ORDER BY date_creation DESC';

    db.query(sql, params, (err, taches) => {
        if (err) return res.send('Erreur : ' + err.message);
        const enrichies = enrichir(taches);
        res.render('index', {
            taches: enrichies,
            enRetard: enrichies.filter(t => t.enRetard),
            recherche: recherche || '',
            filtreStatut: statut || '',
            filtrePriorite: priorite || ''
        });
    });
});

// ── AFFICHER FORMULAIRE AJOUT ──
router.get('/ajouter', (req, res) => {
    res.render('ajouter', { erreur: null });
});

// ── TRAITER FORMULAIRE AJOUT ──
router.post('/ajouter', (req, res) => {
    const { titre, description, priorite, date_limite, responsable } = req.body;

    if (!titre || !priorite || !date_limite || !responsable) {
        return res.render('ajouter', { erreur: 'Tous les champs obligatoires doivent être remplis.' });
    }

    const sql = `INSERT INTO tache (titre, description, priorite, statut, date_limite, responsable)
               VALUES (?, ?, ?, 'a faire', ?, ?)`;

    db.query(sql, [titre, description, priorite, date_limite, responsable], (err) => {
        if (err) return res.send('Erreur : ' + err.message);
        res.redirect('/');
    });
});

// ── CHANGER LE STATUT ──
router.get('/statut/:id', (req, res) => {
    db.query('SELECT statut FROM tache WHERE id = ?', [req.params.id], (err, rows) => {
        if (err || rows.length === 0) return res.redirect('/');

        const suivant = prochainStatut[rows[0].statut];
        if (!suivant) return res.redirect('/');

        db.query('UPDATE tache SET statut = ? WHERE id = ?', [suivant, req.params.id], () => {
            res.redirect('/');
        });
    });
});

// ── AFFICHER FORMULAIRE MODIFICATION ──
router.get('/modifier/:id', (req, res) => {
    db.query('SELECT * FROM tache WHERE id = ?', [req.params.id], (err, rows) => {
        if (err || rows.length === 0) return res.redirect('/');
        const tache = rows[0];
        if (tache.statut === 'termine') return res.redirect('/');
        tache.dateLimiteStr = tache.date_limite ? tache.date_limite.toISOString().split('T')[0] : '';
        res.render('modifier', { tache, erreur: null });
    });
});

// ── TRAITER FORMULAIRE MODIFICATION ──
router.post('/modifier/:id', (req, res) => {
    const { titre, description, priorite, date_limite, responsable } = req.body;
    const sql = `UPDATE tache SET titre=?, description=?, priorite=?, date_limite=?, responsable=? WHERE id=?`;
    db.query(sql, [titre, description, priorite, date_limite, responsable, req.params.id], (err) => {
        if (err) return res.send('Erreur : ' + err.message);
        res.redirect('/');
    });
});

// ── SUPPRIMER ──
router.get('/supprimer/:id', (req, res) => {
    db.query('DELETE FROM tache WHERE id = ?', [req.params.id], (err) => {
        if (err) return res.send('Erreur : ' + err.message);
        res.redirect('/');
    });
});

// ── TABLEAU DE BORD ──
router.get('/dashboard', (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    db.query('SELECT COUNT(*) AS total FROM tache', (err, r1) => {
        db.query("SELECT COUNT(*) AS terminees FROM tache WHERE statut = 'termine'", (err2, r2) => {
            db.query("SELECT COUNT(*) AS enRetard FROM tache WHERE statut != 'termine' AND date_limite < ?", [today], (err3, r3) => {
                const total = r1[0].total;
                const terminees = r2[0].terminees;
                const enRetard = r3[0].enRetard;
                const pourcentage = total > 0 ? Math.round((terminees / total) * 100) : 0;
                res.render('dashboard', { total, terminees, enRetard, pourcentage });
            });
        });
    });
});

module.exports = router;