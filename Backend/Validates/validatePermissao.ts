// Script de validação de dados de Permissao para requisições
import { z } from "zod";

const mensagensErros = {
    permissao: [
        "Tipo de permissão fornecida não existe foi é inválida."
    ],
    projeto: [
        "ID de projeto não fornecido ou ID inválido.",
        "ID de projeto é menor que 1."
    ],
    usuario: [
        "ID de usuario não fornecido ou ID inválido.",
        "ID de usuario é menor que 1."
    ],
};

const { permissao, usuario, projeto } = mensagensErros;

const parametrosValidade = {
    tipoPermissao: z.literal(["R-PTA", "CRUD-A", "CRUD-TA", "CRUD-PTA"], permissao[0]),
    ID_usuario: z.number(usuario[0]).gte(1, usuario[1]),
    ID_projeto: z.number(projeto[0]).gte(1, projeto[1])
};

const dadosPermissao = z.object(parametrosValidade);

export default dadosPermissao;