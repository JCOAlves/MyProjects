// Modelo Sequelize de tarefa
import { DataTypes, Model, type InferAttributes, type InferCreationAttributes, type CreationOptional, type NonAttribute, type ForeignKey } from '@sequelize/core';
import { Attribute, PrimaryKey, AutoIncrement, NotNull, Table, BelongsTo, Default } from '@sequelize/core/decorators-legacy';
import validator from "validator";
import Projeto from './Projeto.ts';

@Table({
    tableName: "tarefa", // Nome EXATO da tabela no seu MySQL
    freezeTableName: true, // Impede o Sequelize de pluralizar
    timestamps: false // Isso impede o Sequelize de tentar criar as colunas de data automaticamente
})
class Tarefa extends Model<InferAttributes<Tarefa>, InferCreationAttributes<Tarefa>> {
    @Attribute({ type: DataTypes.INTEGER })
    @PrimaryKey
    @AutoIncrement
    declare ID_tarefa: CreationOptional<number>;

    @Attribute({
        type: DataTypes.STRING(100), validate: {
            validacaoNome(nomeTarefa: string) {
                if (nomeTarefa.trim().length > 100)
                    throw new Error("Nome de tarefa ultrapassou limite de 100 caracteres do banco de dados.");
            }
        }
    })
    @NotNull
    declare nomeTarefa: string;

    @Attribute({ type: DataTypes.TEXT })
    @NotNull
    declare descricaoTarefa: CreationOptional<string>;

    @Attribute({
        type: DataTypes.DATE, validate: {
            validacaoData(dataInicio: unknown) {
                if (!(dataInicio instanceof Date) || Number.isNaN(dataInicio.getTime()))
                    throw new Error("A data de inicio fornecida não corresponde com uma data real no calendario.");
            }
        }
    })
    declare dataInicio: CreationOptional<string>;

    @Attribute({
        type: DataTypes.DATE, validate: {
            validacaoData(dataFim: unknown) {
                if (!(dataFim instanceof Date) || Number.isNaN(dataFim.getTime()))
                    throw new Error("A data de fim fornecida não corresponde com uma data real no calendario.");
            }
        }
    })
    declare dataFim: CreationOptional<string>;

    @Attribute({ type: DataTypes.ENUM("Não Iniciada", "Em Desenvolvimento", "Concluída") })
    @Default("Não Iniciada")
    declare statusTarefa: CreationOptional<string>;

    @Attribute({ type: DataTypes.DATE })
    @NotNull
    @Default(DataTypes.NOW)
    declare dataCriacao: CreationOptional<string>;

    // Chave Estrangeira de ID Projeto
    @Attribute({ type: DataTypes.INTEGER })
    @NotNull
    declare ID_projeto: ForeignKey<Projeto["ID_projeto"]>

    @BelongsTo(() => Projeto, "ID_projeto")
    declare projeto?: NonAttribute<Projeto>
};

export default Tarefa;