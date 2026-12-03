// Funções CRUD das rotas de Usuário
import { type Request, type Response } from "express";
import { Op } from '@sequelize/core';
import Usuario from "../Models/Usuario.ts";
import Projeto from "../Models/Projeto.ts";
import dadosUsuario from "../Validates/validateUsuario.ts";
import ResponseHTTP from "../Config/RespostaHTTP.ts";
import { criptografiaSenha, comparacaoSenhas } from "../Config/criptografiaSenha.ts";


// GET usuários
const listaUsuarios = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const { nome, nickname, email } = req.query;

        type Filtros = {
            nome?: { [Op.like]: string },
            nickname?: { [Op.like]: string },
            email?: { [Op.like]: string }
        };

        const parametrosUsuario: Filtros = {};
        if (nome) parametrosUsuario.nome = { [Op.like]: `${nome}%` };
        if (nickname) parametrosUsuario.nickname = { [Op.like]: `${nickname}%` };
        if (email) parametrosUsuario.email = { [Op.like]: `${email}%` };

        let usuariosLista: Usuario[] = [];
        nome || nickname || email ?
            usuariosLista = await Usuario.findAll({ where: parametrosUsuario, attributes: ["ID_usuario", "nomeUsuario", "nicknameUsuario", "emailUsuario"], include: { model: Projeto, through: { attributes: [] } } }) :
            usuariosLista = await Usuario.findAll({ attributes: ["ID_usuario", "nomeUsuario", "nicknameUsuario", "emailUsuario"], include: { model: Projeto, through: { attributes: [] } } });

        if (usuariosLista.length === 0) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Usuários não encontrados ou não existentes no sistema", usuariosLista);
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        const RespostaHTTP = new ResponseHTTP(true, 200, "Usuários do sistema listados com sucesso", usuariosLista);
        RespostaHTTP.mostrarMensagem();
        return res.status(200).json(RespostaHTTP.returnJSON());

    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na listagem de usuários do sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// GET usuário por ID
const listaUsuarioID = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const { ID } = req.params;

        if (Number.isNaN(Number(ID)) || !ID) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "ID de usuário não foi fornecido ou é inválido");
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const usuarioID: Usuario | null = await Usuario.findByPk(Number(ID), { attributes: ["ID_usuario", "nomeUsuario", "nicknameUsuario", "emailUsuario"], include: { model: Projeto, through: { attributes: [] } } });

        if (!usuarioID) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Usuário relacionado ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        const RespostaHTTP = new ResponseHTTP(true, 200, "Usuário listado por ID com sucesso", usuarioID);
        RespostaHTTP.mostrarMensagem();
        return res.status(200).json(RespostaHTTP.returnJSON());

    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na listagem de usuário do sistema por ID", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// POST de usuário
const cadastraUsuario = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const dadosRequisicao = dadosUsuario.safeParse(req.body);
        const { success, data, error } = dadosRequisicao;

        if (!success) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "Erro nos dados enviados na requisição de criação de usuário", null, error);
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const nicknameExistente: Usuario | null = await Usuario.findOne({ where: { nicknameUsuario: data.nicknameUsuario } });
        if (nicknameExistente) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "Já existe um usuário no sistema com o nickname fornecido", null);
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const emailExistente: Usuario | null = await Usuario.findOne({ where: { emailUsuario: data.emailUsuario } });
        if (emailExistente) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "Já existe um usuário no sistema com o endereço de email fornecido", null);
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        data.senhaUsuario = await criptografiaSenha(data.senhaUsuario);

        const novoUsuario = await Usuario.create(data);
        if (novoUsuario) {
            const { ID_usuario, nomeUsuario, nicknameUsuario, emailUsuario } = novoUsuario;
            const dadosRegistrados = { ID_usuario: ID_usuario, nomeUsuario: nomeUsuario, nicknameUsuario: nicknameUsuario, emailUsuario: emailUsuario }
            const RespostaHTTP = new ResponseHTTP(true, 201, "Novo usuário cadastrado no sistema com sucesso", dadosRegistrados);
            RespostaHTTP.mostrarMensagem();
            return res.status(201).json(RespostaHTTP.returnJSON());
        };

    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro no cadastro de novo usuário no sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// PUT de usuário
const editaUsuario = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const dadosRequisicao = dadosUsuario.safeParse(req.body);
        const { success, data, error } = dadosRequisicao;
        const { ID } = req.params;

        if (!success) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "Erro nos dados enviados na requisição de atualização de usuário", null, error);
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        if (Number.isNaN(Number(ID)) || !ID) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "ID de usuário não foi fornecido ou é inválido");
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const usuarioID: Usuario | null = await Usuario.findByPk(Number(ID));
        if (!usuarioID) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Usuário relacionado ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        let dadosAlterados: boolean = false;
        if (data.nomeUsuario !== usuarioID.nomeUsuario) {
            usuarioID.nomeUsuario = data.nomeUsuario;
            if (dadosAlterados === false) dadosAlterados = true;
        };

        if (data.nicknameUsuario !== usuarioID.nicknameUsuario) {
            usuarioID.nicknameUsuario = data.nicknameUsuario;
            if (dadosAlterados === false) dadosAlterados = true;
        };

        if (data.emailUsuario !== usuarioID.emailUsuario) {
            usuarioID.emailUsuario = data.emailUsuario;
            if (dadosAlterados === false) dadosAlterados = true;
        };
        
        if (!(await comparacaoSenhas(data.senhaUsuario, usuarioID.senhaUsuario))) {
            usuarioID.senhaUsuario = await criptografiaSenha(data.senhaUsuario);
            if (dadosAlterados === false) dadosAlterados = true;
        };

        if (!dadosAlterados) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "Os novos dados de usuário enviados são identicos aos já existentes ou são inválidos");
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };
        
        await usuarioID.save();
        const RespostaHTTP = new ResponseHTTP(true, 200, "Dados de usuário atualizados com sucesso");
        RespostaHTTP.mostrarMensagem();
        return res.status(200).json(RespostaHTTP.returnJSON());

    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na edição de novos dados de usuário do sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// DELETE de usuário
const deletaUsuario = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const { ID } = req.params;

        if (Number.isNaN(Number(ID)) || !ID) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "ID de usuário não foi fornecido ou é inválido");
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const usuarioID: Usuario | null = await Usuario.findByPk(Number(ID));
        if (!usuarioID) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Usuário relacionado ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        await usuarioID.destroy();
        const RespostaHTTP = new ResponseHTTP(true, 200, "Usuário excluido do sistema com sucesso");
        RespostaHTTP.mostrarMensagem();
        return res.status(200).json(RespostaHTTP.returnJSON());

    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na exclusão de usuário do sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

export { listaUsuarios, listaUsuarioID, cadastraUsuario, editaUsuario, deletaUsuario }; 
