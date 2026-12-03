// Funções da rotas de Tarefa
import { type Request, type Response } from "express";
import { Op } from '@sequelize/core';
import Tarefa from "../Models/Tarefa.ts";
import Projeto from "../Models/Projeto.ts";
import dadosTarefa from "../Validates/validateTarefa.ts";
import ResponseHTTP from "../Config/RespostaHTTP.ts";


// GET de tarefas
const listaTarefas = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const { nome, texto, projeto } = req.query;

        type Filtros = {
            nome?: { [Op.like]: string },
            texto?: { [Op.like]: string },
            projeto?: number
        };

        const parametrosTarefa: Filtros = {};
        if (nome) parametrosTarefa.nome = { [Op.like]: `${nome}%` };
        if (texto) parametrosTarefa.texto = { [Op.like]: `%${texto}%` };
        if (!Number.isNaN(Number(projeto)) && projeto) parametrosTarefa.projeto = Number(projeto);

        let tarefasLista: Tarefa[] = [];
        nome || texto || projeto ?
            tarefasLista = await Tarefa.findAll({
                where: parametrosTarefa,
                attributes: ["ID_tarefa", "nomeTarefa", "descricaoTarefa", "dataInicio", "dataFim", "statusTarefa", "dataCriacao"],
                include: { model: Projeto, attributes: ["ID_projeto", "nomeProjeto"] }
            })
            : tarefasLista = await Tarefa.findAll({
                attributes: ["ID_tarefa", "nomeTarefa", "descricaoTarefa", "dataInicio", "dataFim", "statusTarefa", "dataCriacao"],
                include: { model: Projeto, attributes: ["ID_projeto", "nomeProjeto"] }
            });

        if (tarefasLista.length === 0) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Tarefas de projetos não encontrados ou não existentes no sistema", tarefasLista);
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        const RespostaHTTP = new ResponseHTTP(true, 200, "Tarefas de projeto do sistema listados com sucesso", tarefasLista);
        RespostaHTTP.mostrarMensagem();
        return res.status(200).json(RespostaHTTP.returnJSON());

    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na listagem de tarefas de projetos do sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// GET de tarefa por ID
const listaTarefaID = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const { ID } = req.params;

        if (Number.isNaN(ID) || !ID) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "ID de tarefa do projeto não foi fornecido ou é inválido");
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const tarefaID: Tarefa | null = await Tarefa.findByPk(Number(ID), {
            attributes: ["ID_tarefa", "nomeTarefa", "descricaoTarefa", "dataInicio", "dataFim", "statusTarefa", "dataCriacao"],
            include: { model: Projeto, attributes: ["ID_projeto", "nomeProjeto"] }
        });

        if (!tarefaID) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Tarefa de projeto relacionado ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        const RespostaHTTP = new ResponseHTTP(true, 200, "Tarefa de projeto listado por ID com sucesso", tarefaID);
        RespostaHTTP.mostrarMensagem();
        return res.status(200).json(RespostaHTTP.returnJSON());

    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na listagem de tarefa de projeto do sistema por ID", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// POST de tarefa
const cadastraTarefa = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const dadosRequisicao = dadosTarefa.safeParse(req.body);
        const { success, data, error } = dadosRequisicao;

        if (!success) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "Erro nos dados enviados na requisição de criação de tarefa", null, error);
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const projetoExistente = await Projeto.findByPk(data.ID_projeto);
        if (!projetoExistente) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Projeto relacionado ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        if (!data.descricaoTarefa) data.descricaoTarefa = "";

        const novaTarefa = await Tarefa.create(data);
        if (novaTarefa) {
            const RespostaHTTP = new ResponseHTTP(true, 201, "Nova tarefa de projeto cadastrada no sistema com sucesso", novaTarefa);
            RespostaHTTP.mostrarMensagem();
            return res.status(201).json(RespostaHTTP.returnJSON());
        };

    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro no cadastro de nova tarefa de projeto no sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// PUT de tarefa
const editaTarefa = async (req: Request, res: Response): Promise<Response | void> => {

    try {
        const dadosRequisicao = dadosTarefa.safeParse(req.body);
        const { success, data, error } = dadosRequisicao;
        const { ID } = req.params;

        if (!success) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "Erro nos dados enviados na requisição de criação de tarefa", null, error);
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const projetoExistente = await Projeto.findByPk(data.ID_projeto);
        if (!projetoExistente) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Projeto relacionado ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        if (Number.isNaN(ID) || !ID) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "ID de tarefa do projeto não foi fornecido ou é inválido");
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const tarefaID: Tarefa | null = await Tarefa.findByPk(Number(ID));
        if (!tarefaID) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Tarefa de projeto relacionado ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        let dadosAlterados: boolean = false;
        if (data.nomeTarefa !== tarefaID.nomeTarefa) {
            tarefaID.nomeTarefa = data.nomeTarefa;
            if (dadosAlterados === false) dadosAlterados = true;
        };

        if (data.descricaoTarefa !== tarefaID.descricaoTarefa && data.descricaoTarefa) {
            tarefaID.descricaoTarefa = data.descricaoTarefa;
            if (dadosAlterados === false) dadosAlterados = true;
        };

        if (typeof data.dataInicio !== "undefined") {
            const novaDataMs = new Date(data.dataInicio).getTime();
            const dataAtualMs = new Date(tarefaID.dataInicio).getTime();

            if (novaDataMs !== dataAtualMs) {
                tarefaID.dataInicio = data.dataInicio;
                if (dadosAlterados === false) dadosAlterados = true;
            };
        };

        if (typeof data.dataFim !== "undefined") {
            const novaDataMs = new Date(data.dataFim).getTime();
            const dataAtualMs = new Date(tarefaID.dataFim).getTime();

            if (novaDataMs !== dataAtualMs) {
                tarefaID.dataFim = data.dataFim;
                if (dadosAlterados === false) dadosAlterados = true;
            };
        };

        if (data.statusTarefa !== tarefaID.statusTarefa && data.statusTarefa) {
            tarefaID.statusTarefa = data.statusTarefa;
            if (dadosAlterados === false) dadosAlterados = true;
        };

        if (!dadosAlterados) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "Os novos dados de tarefa enviados são identicos aos já existentes ou são inválidos");
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };
        
        await tarefaID.save();
        const RespostaHTTP = new ResponseHTTP(true, 200, "Dados de tarefa do projeto atualizados com sucesso");
        RespostaHTTP.mostrarMensagem();
        return res.status(200).json(RespostaHTTP.returnJSON());

    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na edição de novos dados de tarefa de projeto do sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

// DELETE de tarefa
const deletaTarefa = async (req: Request, res: Response): Promise<Response | void> => {
    try {
        const { ID } = req.params;

        if (Number.isNaN(ID) || !ID) {
            const RespostaHTTP = new ResponseHTTP(false, 400, "ID de tarefa do projeto não foi fornecido ou é inválido");
            RespostaHTTP.mostrarMensagem();
            return res.status(400).json(RespostaHTTP.returnJSON());
        };

        const tarefaID: Tarefa | null = await Tarefa.findByPk(Number(ID));
        if (!tarefaID) {
            const RespostaHTTP = new ResponseHTTP(false, 404, "Tarefa de projeto relacionado ao ID não foi encontrado ou não existe no sistema");
            RespostaHTTP.mostrarMensagem();
            return res.status(404).json(RespostaHTTP.returnJSON());
        };

        await tarefaID.destroy();
        const RespostaHTTP = new ResponseHTTP(true, 200, "Tarefa de projeto excluido do sistema com sucesso");
        RespostaHTTP.mostrarMensagem();
        return res.status(200).json(RespostaHTTP.returnJSON());


    } catch (error) {
        const RespostaHTTP = new ResponseHTTP(false, 500, "Erro na exclusão de tarefa de projeto do sistema", null, error);
        RespostaHTTP.mostrarMensagem();
        return res.status(500).json(RespostaHTTP.returnJSON());
    };
};

export { listaTarefas, listaTarefaID, cadastraTarefa, editaTarefa, deletaTarefa };

