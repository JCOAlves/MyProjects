// Script de validação de dados de verificação de credenciais de Usuario para login
import { z } from "zod";

const mensagensErros = {
    nickname: [ "Nickname de usuário não foi fornecido ou nickname inválido." ],
    email: [ "Endereço de email de usuário não foi fornecida ou email inválido." ],
    senha: [ "Senha de usuário não foi fornecida ou senha inválida." ]
};

const { nickname, email, senha } = mensagensErros;

const parametrosValidade = {
    nicknameUsuario: z.string(nickname[0]).optional(),
    emailUsuario: z.email(email[0]),
    senhaUsuario: z.string(senha[0])
};

const dadosLogin = z.object(parametrosValidade);

export default dadosLogin;