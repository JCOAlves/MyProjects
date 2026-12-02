import { type Request, type Response } from "express";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import Usuario from "../Models/Usuario.ts";
import { Op } from '@sequelize/core';
import dadosLogin from "../Validates/validateLogin.ts";
import { comparacaoSenhas } from "../Config/criptografiaSenha.ts";
import ResponseHTTP from "../Config/RespostaHTTP.ts";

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
            const RespostaHTTP = new ResponseHTTP(false, 404, "Não foram encontradas no sistema as credenciais de usuário fornecidas", null);
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        const ResultadoComparacao = await comparacaoSenhas(senhaUsuario, usuarioExistente.senhaUsuario);
        if (!ResultadoComparacao){
            const RespostaHTTP = new ResponseHTTP(false, 401, "Credenciais de usuário fornecidas estão incorretas", null);
            RespostaHTTP.mostrarMensagem();
            return res.status(401).json(RespostaHTTP.returnJSON());
        };

        // Salvamento de Token na Session do servidor
        const dadosUsuario = {
            ID_usuario: usuarioExistente.ID_usuario,
            nomeUsuario: usuarioExistente.nomeUsuario,
            nicknameUsuario: usuarioExistente.nicknameUsuario
        };
        const ChaveJWT: string = process.env.ChaveJWT as string;
        const Token = jwt.sign(dadosUsuario, ChaveJWT, { expiresIn: '2h' }); // 2 horas de duração sem atividade 
        req.session.JWT = Token;

        const RespostaHTTP = new ResponseHTTP(true, 200, "Login de usuário no sistema realizado com sucesso", null);
        RespostaHTTP.mostrarMensagem();
        return res.status(200).json(RespostaHTTP.returnJSON());
    
        
    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na realização de login de usuário no sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// Função de verificação de login no sistema
const confirmLogin = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        
        
    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// Função de logout do sistema
const Logout = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const { logout=true } = req.body;

        if (!logout && !req.session) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Sessão de usuário não existe no sistema ou não foi encontrada", null);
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

            const RespostaHTTP = new ResponseHTTP(true, 200, "Logout de usuário do sistema realizado com sucesso", null);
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
