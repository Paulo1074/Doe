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

// Serve arquivos estáticos da pasta public
app.use(express.static(path.join(__dirname, "public")));

// Configuração de sessão
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: true,
}));

// Inicializa passport
app.use(passport.initialize());
app.use(passport.session());

// Configuração do Google OAuth usando a variável do .env
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.GOOGLE_CALLBACK_URL,
}, (accessToken, refreshToken, profile, done) => {
  // Aqui você pode salvar os dados do usuário no banco
  return done(null, profile);
}));

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

// Rota para iniciar login com Google
app.get("/auth/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

// Callback do Google
app.get("/auth/google/callback",
  passport.authenticate("google", { failureRedirect: "/" }),
  (req, res) => {
    // Tenta redirecionar; se não funcionar, envia o arquivo diretamente
    const homePath = path.join(__dirname, "public", "home.html");
    res.sendFile(homePath, (err) => {
      if (err) {
        console.error("Erro ao enviar home.html:", err);
        res.redirect("/home.html"); // fallback
      }
    });
  }
);

// Logout opcional
app.get("/logout", (req, res, next) => {
  req.logout(err => {
    if (err) return next(err);
    res.redirect("/");
  });
});

// Inicia o servidor
app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
