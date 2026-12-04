import express, { type Express, type Request, type Response } from "express";
import verificacaoBD from "./Config/verificacaoBD.ts";
import CORS from "./Config/CORS.ts";
import Session from "./Config/Session.ts";
import dotenv from "dotenv";

// Subrotas
import UsuarioRoutes from "./Routes/UsuarioRoutes.ts";
import ProjetoRoutes from "./Routes/ProjetoRoutes.ts";
import AnotacaoRoutes from "./Routes/AnotacaoRoutes.ts";
import TarefaRoutes from "./Routes/TarefaRoutes.ts";
import PermissaoRoutes from "./Routes/PermissaoRoutes.ts";
import AutenticacaoRoutes from "./Routes/AutenticacaoRoutes.ts";

dotenv.config();

const app: Express = express();
const HOST: string = process.env.HOST || "localhost";
const PORT: number = Number(process.env.PORT) || 3000;

verificacaoBD(); 
app.use(express.json())
app.use(CORS);
app.use(Session);

// para que req.ip seja o IP real do cliente, e não o do proxy.
app.set('trust proxy', 1);

app.get('/', (req: Request, res: Response) => {
  res.send(`<h1 style="text-align: center; margin-top: 40px;">Servidor rodando em http://${HOST}:${PORT}</h1>`);
});

app.use("/", AutenticacaoRoutes);
app.use("/usuarios", UsuarioRoutes);
app.use("/projetos", ProjetoRoutes);
app.use("/anotacoes", AnotacaoRoutes);
app.use("/tarefas", TarefaRoutes);
app.use("/permissoes", PermissaoRoutes);

app.all("/*notfound", (req: Request, res: Response) => {
  console.log("Rota de API não encontrada ou não existente");
  res.status(404).send("Rota de API não encontrada ou não existente");
});

app.listen(PORT, () => {
    console.log(`\n---| Servidor rodando em http://${HOST}:${PORT} |---`);
});