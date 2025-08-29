const GoogleStrategy = require('passport-google-oauth20').Strategy;

// Armazenamento dos usuários em memória
let users = [];
let userIdCounter = 1;

module.exports = function(passport) {

  // Serializar/Deserializar usuário
  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser((id, done) => {
    const user = users.find(u => u.id === id);
    done(null, user);
  });

  // Configurar Google OAuth
  passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: "http://localhost:3000/auth/google/callback"

    },
    (accessToken, refreshToken, profile, done) => {
      // Verificar se usuário já existe
      let user = users.find(u => u.googleId === profile.id);
      
      if (user) {
        // Usuário já existe, só fazer login
        console.log('Usuário existente logado:', user.name);
        return done(null, user);
      }
      
      // Criar novo usuário
      user = {
        id: userIdCounter++,
        googleId: profile.id,
        name: profile.displayName,
        email: profile.emails[0].value,
        avatar: profile.photos[0]?.value,
        createdAt: new Date()
      };
      
      users.push(user);
      console.log('Novo usuário cadastrado:', user.name);
      console.log('Total de usuários:', users.length);
      
      return done(null, user);
    }
  ));

  const express = require('express');
  const router = express.Router();

  // Login com Google
  router.get('/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
  );

  // Callback após login
  router.get('/google/callback',
    passport.authenticate('google', { failureRedirect: '/' }),
    (req, res) => {
      res.redirect('/home'); // Redireciona após login
    }
  );

  // NOVA ROTA: Ver dados do usuário logado
  router.get('/user', (req, res) => {
    if (req.isAuthenticated()) {
      res.json({
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        avatar: req.user.avatar,
        authenticated: true
      });
    } else {
      res.status(401).json({ authenticated: false });
    }
  });

  // NOVA ROTA: Ver todos os usuários cadastrados
  router.get('/users', (req, res) => {
    res.json({
      total: users.length,
      users: users.map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        createdAt: u.createdAt
      }))
    });
  });

  return router;
}