// Funções da rotas de autenticação de usuário
import express from "express";
import { confirmLogin, Login, Logout } from "../Controllers/AutenticacaoController.ts";
import ReqLimit from "../Config/Requestlimit.ts";

const app = express.Router();

app.use(ReqLimit);

app.post("/login", Login);
app.get("/confirmLogin", confirmLogin);
app.get("/logout", Logout);

export default app;