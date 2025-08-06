const express = require('express');
const session = require('express-session');
const passport = require('passport'); // Import the passport configuration
require('dotenv').config();
require('./auth'); // Ensure the auth.js file is required to initialize passport strategies
const app = express();

//configuramos el motor de las plantillas
app.set('view engine', 'ejs');

//Usar un middleware de sesiÃ³n
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false
}));
// Inicializar Passport
app.use(passport.initialize());
app.use(passport.session());

//servir archivos estÃ¡ticos (CSS, JS, etc.)
app.use(express.static('views'));

// middleware para proteger rutas
function isLoggedIn(req, res, next) {
    req.user ? next() : res.redirect('');
}

//Ruta principal
app.get('/', (req, res) => {
    res.render('index', { user: req.user });
});

// Ruta para iniciar sesión con Google
app.get('/auth/google', passport.authenticate('google', {
    scope: ['profile', 'email']
}));

// Ruta para iniciar sesión con GitHub
app.get('/auth/github', passport.authenticate('github', {
    scope: ['user:email']
}));

// Callback de Google
app.get('/auth/google/callback',
    passport.authenticate('google', {
        successRedirect: '/profile',
        failureRedirect: '/auth/failure'
    })
);

// Callback de GitHub
app.get('/auth/github/callback',
    passport.authenticate('github', {
        successRedirect: '/profile',
        failureRedirect: '/auth/failure'
    })
);

// Ruta de perfil protegida
app.get('/profile', isLoggedIn, (req, res) => {
    res.render('profile', { 
        user: {
            displayName: req.user.displayName,
            emails: [{ value: req.user.email }],
            photos: [{ value: req.user.photo }]
        },
        token: req.user.accessToken
    });
}); 

// Nueva ruta protegida
app.get('/dashboard', isLoggedIn, (req, res) => {
    res.send('Bienvenido al dashboard protegido, ' + req.user.displayName);
});

//Ruta para cerrar sesiÃ³n
app.get('/logout', (req, res) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }
        req.session.destroy(() => { // Destruye la sesión para mayor seguridad
            res.redirect('/');
        });
    });
});

//iniciar el servidor
const PORT = 3000
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});