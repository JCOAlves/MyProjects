import { type Request, type Response, type NextFunction } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import dotenv from "dotenv";
import ResponseHTTP from "./RespostaHTTP.ts";

dotenv.config();

// Função de verificação de token JWT
const ValidacaoToken = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { JWT } = req.session;
        const ChaveJWT: string = process.env.ChaveJWT as string;

        if (!JWT) {
            const RespostaHTTP = new ResponseHTTP(false, 401, "Requisição não autorizada", null, "Token ausente ou expirado");
            RespostaHTTP.mostrarMensagem();
            return res.status(401).json(RespostaHTTP.returnJSON());
        };

        type credenciaisLogin = JwtPayload & {
            ID_usuario: number,
            nomeUsuario: string,
            nicknameUsuario: string
        };
        const dadosDecodificados: credenciaisLogin = jwt.verify(JWT, ChaveJWT) as credenciaisLogin;

        if (!dadosDecodificados.ID_usuario) {
            const RespostaHTTP = new ResponseHTTP(false, 401, "Requisição não autorizada", null, "Token inválido");
            RespostaHTTP.mostrarMensagem();
            return res.status(401).json(RespostaHTTP.returnJSON());
        };

        const RespostaHTTP = new ResponseHTTP(true, 200, "Token da requisição validado");
        RespostaHTTP.mostrarMensagem();
        next(); // Continua para a função controller

    } catch (error) {
        if (error instanceof jwt.TokenExpiredError || error instanceof jwt.JsonWebTokenError) {
            req.session.destroy(() => {});
            const RespostaHTTP = new ResponseHTTP(false, 401, "Requisição não autorizada", null, "Token ausente ou expirado");
            RespostaHTTP.mostrarMensagem();
            return res.status(401).json(RespostaHTTP.returnJSON());
        };

        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na verificação de token", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

export default ValidacaoToken;