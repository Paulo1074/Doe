import express from "express";
import session from "express-session";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ===== Servir arquivos estáticos =====
app.use(express.static(path.join(__dirname, "public")));

// ===== Configuração de sessão =====
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false, // importante para não criar sessão desnecessária
}));

// ===== Inicializa Passport =====
app.use(passport.initialize());
app.use(passport.session());

// ===== Configuração do Google OAuth =====
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.GOOGLE_CALLBACK_URL
}, (accessToken, refreshToken, profile, done) => {
  // Retorna o perfil do usuário
  return done(null, profile);
}));

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

// ===== Middleware para rotas protegidas =====
function ensureAuth(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.redirect("/");
}

// ===== Rotas =====

// Página inicial pública
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Inicia login com Google
app.get("/auth/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

// Callback do Google
app.get("/auth/google/callback",
  passport.authenticate("google", { failureRedirect: "/" }),
  (req, res) => {
    // Redireciona para rota protegida /home
    res.redirect("/home");
  }
);

// Rota home (usuário logado)
app.get("/home", ensureAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "home.html"));
});

// Rota para obter dados do usuário logado (para front-end)
app.get("/api/user", ensureAuth, (req, res) => {
  res.json({ name: req.user.displayName });
});

// Logout seguro
app.get("/logout", (req, res, next) => {
  req.logout(err => {
    if (err) return next(err);
    res.redirect("/");
  });
});

// ===== Inicia servidor =====
app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
