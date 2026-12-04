import session from "express-session";
import dotenv from "dotenv";

dotenv.config();

// Tipagem para o JWT na sessão
declare module "express-session" {
    interface SessionData { JWT?: string; }
};

const NomeCookie: string = process.env.NomeCookie || "cookie-myprojects";
const ChaveSESSION: string = process.env.ChaveSESSION as string;

const ConfigSession = {
    name: NomeCookie, // Nome do cookie
    secret: ChaveSESSION, // Essencial para assinar o cookie. Substitua por uma string segura
    resave: false, // Salva a sessão mesmo se não modificada
    saveUninitialized: false, // Salva sessão para usuários não logados
    cookie: {
        httpOnly: true, // Bloqueia o acesso ao cookie via JavaScript do navegador
        secure: false, // Mantenha false se estiver usando HTTP (localhost)
        maxAge: 60 * 60 * 1000 * 2 // 2 horas de duração sem atividade
    }
};

const Session = session(ConfigSession);

export default Session;