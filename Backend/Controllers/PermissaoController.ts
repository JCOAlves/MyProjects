// Funções CRUD das rotas de Permissão
import { type Request, type Response } from "express";
import { Op } from '@sequelize/core';
import Permissao from "../Models/Permissao.ts";
import Usuario from "../Models/Usuario.ts";
import Projeto from "../Models/Projeto.ts";
import dadosPermissao from "../Validates/validatePermissao.ts";
import ResponseHTTP from "../Config/RespostaHTTP.ts";


// GET de permissões
const listaPermissoes = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const { tipo, projeto } = req.query;

        type Filtros = {
            tipo?: string,
            projeto?: number
        };

        const parametrosPermissao: Filtros = {};
        if (tipo) parametrosPermissao.tipo = tipo as string;
        if (!Number.isNaN(Number(projeto)) && projeto) parametrosPermissao.projeto = Number(projeto);

        let permissoesLista: Permissao[] = [];
        tipo || projeto ?
            permissoesLista = await Permissao.findAll({
                where: parametrosPermissao,
                attributes: ["ID_permissao", "tipoPermissao", "valorPermissao"],
                include: [
                    { model: Usuario, attributes: ["ID_usuario", "nomeUsuario", "nicknameUsuario"] },
                    { model: Projeto, attributes: ["ID_projeto", "nomeProjeto"] }
                ]
            })
            : permissoesLista = await Permissao.findAll({
                attributes: ["ID_permissao", "tipoPermissao", "valorPermissao"],
                include: [
                    { model: Usuario, attributes: ["ID_usuario", "nomeUsuario", "nicknameUsuario"] },
                    { model: Projeto, attributes: ["ID_projeto", "nomeProjeto"] }
                ]
            });

        if (permissoesLista.length === 0) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Permissões de usuários não encontrados ou não existentes no sistema", permissoesLista);
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        const RespostaHTTP = new ResponseHTTP(true, 200, "Permissões de usuários do sistema listados com sucesso", permissoesLista);
        RespostaHTTP.mostrarMensagem();
        return res.status(200).json(RespostaHTTP.returnJSON());

    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na listagem de permissões de usuários sob projetos do sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// GET de permissão por ID
const listaPermissaoID = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const { ID } = req.params;

        if (Number.isNaN(ID) || !ID) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "ID de Permissão não foi fornecido ou é inválido");
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const permissaoID: Permissao | null = await Permissao.findByPk(Number(ID), {
            attributes: ["ID_permissao", "tipoPermissao", "valorPermissao"],
            include: [
                { model: Usuario, attributes: ["ID_usuario", "nomeUsuario", "nicknameUsuario"] },
                { model: Projeto, attributes: ["ID_projeto", "nomeProjeto"] }
            ]
        });

        if (!permissaoID) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Permissão de usuário relacionada ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        const RespostaHTTP = new ResponseHTTP(true, 200, "Permissão de usuário listado por ID com sucesso", permissaoID);
        RespostaHTTP.mostrarMensagem();
        return res.status(200).json(RespostaHTTP.returnJSON());

    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na listagem de permissão de usuário sob projeto do sistema por ID", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// POST de permissão
const atribuiPermissao = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const dadosRequisicao = dadosPermissao.safeParse(req.body);
        const { success, data, error } = dadosRequisicao;

        if (!success) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "Erro nos dados enviados na requisição de atribuição de permissão", null, error);
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const usuarioExistente: Usuario | null = await Usuario.findByPk(data.ID_usuario);
        if (!usuarioExistente) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Usuário relacionado ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        const projetoExistente = await Projeto.findByPk(data.ID_projeto);
        if (!projetoExistente) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Projeto relacionado ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        const { ID_projeto, ID_usuario } = data;
        const permissaoExistente: Permissao | null = await Permissao.findOne({ where: { [Op.or]: { ID_projeto: ID_projeto, ID_usuario: ID_usuario } } });
        if (permissaoExistente) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "Usuário já possui uma permissão relacionada ao projeto");
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        let valorPermissao: string = "";
        ["C", "R", "U", "D", "P", "T", "A"].forEach(digito => req.body.tipoPermissao.includes(digito) ? valorPermissao += "1" : valorPermissao += "0");

        const novaPermissao = await Permissao.create({ ...data, valorPermissao: Number(valorPermissao) });
        if (novaPermissao) {
            const RespostaHTTP = new ResponseHTTP(true, 201, "Nova permissão de projeto do sistema atribuida com sucesso ao usuário", novaPermissao);
            RespostaHTTP.mostrarMensagem();
            return res.status(201).json(RespostaHTTP.returnJSON());
        };

    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na atribuição de permissão de usuário a um projeto no sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// PUT de permissão
const editaPermissao = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const dadosRequisicao = dadosPermissao.safeParse(req.body);
        const { success, data, error } = dadosRequisicao;
        const { ID } = req.params;

        if (!success) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "Erro nos dados enviados na requisição de atribuição de permissão", null, error);
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const usuarioExistente: Usuario | null = await Usuario.findByPk(data.ID_usuario);
        if (!usuarioExistente) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Usuário relacionado ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        const projetoExistente = await Projeto.findByPk(data.ID_projeto);
        if (!projetoExistente) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Projeto relacionado ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        const { ID_projeto, ID_usuario } = data;
        const permissaoExistente: Permissao | null = await Permissao.findOne({ where: { [Op.or]: { ID_projeto: ID_projeto, ID_usuario: ID_usuario } } });
        if (permissaoExistente) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "Usuário já possui uma permissão relacionada ao projeto");
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        if (Number.isNaN(ID) || !ID) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "ID de Permissão não foi fornecido ou é inválido");
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const permissaoID: Permissao | null = await Permissao.findByPk(Number(ID));
        if (!permissaoID) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Permissão de usuário relacionada ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        let dadosAlterados: boolean = false;
        if (data.tipoPermissao !== permissaoID.tipoPermissao) {
            permissaoID.tipoPermissao = data.tipoPermissao;

            let valorPermissao: string = "";
            ["C", "R", "U", "D", "P", "T", "A"].forEach(digito => req.body.tipoPermissao.includes(digito) ? valorPermissao += "1" : valorPermissao += "0");
            permissaoID.valorPermissao = Number(valorPermissao)

            if (!dadosAlterados) dadosAlterados = true;
        };

        if (dadosAlterados) {
            await permissaoID.save();
            const RespostaHTTP = new ResponseHTTP(true, 200, "Dados do permissão de usuário atualizados com sucesso");
            RespostaHTTP.mostrarMensagem();
            return res.status(200).json(RespostaHTTP.returnJSON());
        };

    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na edição de novos dados de permissão de usuário sob projeto do sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// DELETE de permissão
const revogaPermissao = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const { ID } = req.params;

        if (Number.isNaN(ID) || !ID) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "ID de Permissão não foi fornecido ou é inválido");
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const permissaoID: Permissao | null = await Permissao.findByPk(Number(ID));
        if (!permissaoID) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Permissão de usuário relacionada ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        await permissaoID.destroy();
        const RespostaHTTP = new ResponseHTTP(true, 200, "Permissão de usuário sob projeto revogada do sistema com sucesso");
        RespostaHTTP.mostrarMensagem();
        return res.status(200).json(RespostaHTTP.returnJSON());


    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na revogação de permissão de usuário sob projeto do sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

export { listaPermissoes, listaPermissaoID, atribuiPermissao, editaPermissao, revogaPermissao };