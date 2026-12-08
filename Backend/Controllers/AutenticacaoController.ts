import { type Request, type Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import dotenv from "dotenv";
import Usuario from "../Models/Usuario.ts";
import { Op } from '@sequelize/core';
import dadosLogin from "../Validates/validateLogin.ts";
import { comparacaoSenhas } from "../Config/criptografiaSenha.ts";
import ResponseHTTP from "../Config/RespostaHTTP.ts";

dotenv.config();

// Função de login no sistema
const Login = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const dadosRequisicao = dadosLogin.safeParse(req.body);
        const { success, data, error } = dadosRequisicao;

        if (!success) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Erro nas credenciais de usuário para login no sistema", null, error);
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        const { nicknameUsuario, emailUsuario, senhaUsuario } = data;

        const paramentrosFiltro: { nicknameUsuario?: string, emailUsuario?: string } = {};
        nicknameUsuario ? paramentrosFiltro.nicknameUsuario = nicknameUsuario : paramentrosFiltro.emailUsuario = emailUsuario;

        const usuarioExistente: Usuario | null = await Usuario.findOne({ where: { [Op.or]: paramentrosFiltro } });
        if (!usuarioExistente){
            const RespostaHTTP = new ResponseHTTP(false, 404, "Não foram encontradas no sistema as credenciais de usuário fornecidas");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        const ResultadoComparacao = await comparacaoSenhas(senhaUsuario, usuarioExistente.senhaUsuario);
        if (!ResultadoComparacao){
            const RespostaHTTP = new ResponseHTTP(false, 401, "Credenciais de usuário fornecidas estão incorretas");
            RespostaHTTP.mostrarMensagem();
            return res.status(401).json(RespostaHTTP.returnJSON());
        };

        // Salvamento de Token na Session do servidor
        const dadosToken = {
            ID_usuario: usuarioExistente.ID_usuario,
            nomeUsuario: usuarioExistente.nomeUsuario,
            nicknameUsuario: usuarioExistente.nicknameUsuario
        };
        const ChaveJWT: string = process.env.ChaveJWT as string;
        const Token = jwt.sign(dadosToken, ChaveJWT, { expiresIn: '2h' }); // 2 horas de duração sem atividade 
        req.session.JWT = Token;

                const dadosUsuario = {
            ID_usuario: usuarioExistente.ID_usuario,
            nomeUsuario: usuarioExistente.nomeUsuario,
            emailUsuario: usuarioExistente.emailUsuario
        };
        const RespostaHTTP = new ResponseHTTP(true, 200, "Login de usuário no sistema realizado com sucesso", dadosUsuario);
        RespostaHTTP.mostrarMensagem();
        return res.status(200).json(RespostaHTTP.returnJSON());

    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na realização de login de usuário no sistema", null, error);
    };
};

// Função de verificação de login no sistema
const confirmLogin = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const { JWT } = req.session;
        const ChaveJWT: string = process.env.ChaveJWT as string;

        if (!JWT) {
            const RespostaHTTP = new ResponseHTTP(false, 401, "Não foram encontradas credenciais de login no sistema ou login não realizado");
            RespostaHTTP.mostrarMensagem();
            return res.status(401).json(RespostaHTTP.returnJSON());
        };

        type credenciaisLogin = JwtPayload & {
            ID_usuario: number,
            nomeUsuario: string,
            nicknameUsuario: string
        };
        const dadosDecodificados: credenciaisLogin = jwt.verify(JWT, ChaveJWT) as credenciaisLogin;

        const usuarioExistente: Usuario | null = await Usuario.findByPk(dadosDecodificados.ID_usuario);
        if (!usuarioExistente) {
            req.session.destroy(() => {});
            const RespostaHTTP = new ResponseHTTP(false, 401, "Usuário vinculado à sessão não foi encontrado no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(401).json(RespostaHTTP.returnJSON());
        };

        const dadosUsuario = {
            ID_usuario: usuarioExistente.ID_usuario,
            nomeUsuario: usuarioExistente.nomeUsuario,
            emailUsuario: usuarioExistente.emailUsuario
        };
        const RespostaHTTP = new ResponseHTTP(true, 200, "Usuário realizou login no sistema com credenciais validas de forma bem-sucedida", dadosUsuario);
        RespostaHTTP.mostrarMensagem();
        return res.status(200).json(RespostaHTTP.returnJSON());
        
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError || error instanceof jwt.JsonWebTokenError) {
            req.session.destroy(() => {});
            const RespostaHTTP = new ResponseHTTP(false, 401, "Sessão expirada ou credenciais de login inválidas");
            RespostaHTTP.mostrarMensagem();
            return res.status(401).json(RespostaHTTP.returnJSON());
        };

        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na confirmação de login de usuário no sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// Função de logout do sistema
const Logout = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        if (!req.session) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Sessão de usuário não existe no sistema ou não foi encontrada");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };
        
        req.session.destroy((error) => {
            if (error) {
                const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na realização logout de usuário do sistema", null, error);
                RespostaHTTP.mostrarMensagem();
                return res.status(500).json(RespostaHTTP.returnJSON());
            };

            const NomeCookie: string = process.env.NomeCookie || "cookie-myprojects";
            res.clearCookie(NomeCookie);

            const RespostaHTTP = new ResponseHTTP(true, 200, "Logout de usuário do sistema realizado com sucesso");
            RespostaHTTP.mostrarMensagem();
            return res.status(200).json(RespostaHTTP.returnJSON());
        });
        
    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na realização logout de usuário do sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

export { Login, confirmLogin, Logout };
