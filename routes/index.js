var express = require('express');
var router = express.Router();

// Usuario unico registrado
var USUARIO = { email: 'admin', password: '1234' };

// GET - Pagina principal (mapa de monumentos)
router.get('/', function(req, res) {
    res.render('index', { title: 'Monumentos de Malaga' });
});

// POST - Login
router.post('/login', function(req, res) {
    var email = req.body.email;
    var password = req.body.password;

    if (email === USUARIO.email && password === USUARIO.password) {
        req.session.user = { email: email };
        res.json({ ok: true });
    } else {
        res.json({ ok: false, error: 'Credenciales incorrectas' });
    }
});

// GET - Logout
router.get('/logout', function(req, res) {
    req.session.destroy();
    res.json({ ok: true });
});

// GET - Comprobar sesion
router.get('/session', function(req, res) {
    if (req.session.user) {
        res.json({ loggedIn: true, user: req.session.user });
    } else {
        res.json({ loggedIn: false });
    }
});

module.exports = router;
