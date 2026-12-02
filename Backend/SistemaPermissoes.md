# Como funciona o sistema de permissões
No **MyProjects**, os registros de permissão do sistema possuem a seguinte estrutura:
```ts
{
  tipoPermissao: string,
  valorPermissao: number,
  ID_projeto: number,
  ID_usuario: number
}
```

## Tipos de Permissão (`tipoPermissao`)
O atributo `tipoPermissao` define o nível de acesso do usuário no projeto, que pode assumir quatro valores:
- **R-PTA:** Apenas leitura.
- **CRUD-A:** Edição de anotações do projeto.
- **CRUD-TA:** Edição de anotações e tarefas do projeto.
- **CRUD-PTA:** Edição de dados do projeto e de todos os seus componentes.

## Lógica de Bits e Hierarquia (`valorPermissao`)
A nomenclatura segue uma máscara de **7 bits** (`0000000`), nos quais:
- **4 primeiros bits:** Representam as operações *CRUD* permitidas (*Create, Read, Update, Delete*).
- **3 últimos bits:** Representam o nível de aplicação que as funções CRUD podem ser aplicadas (*Projeto, Tarefas, Anotações*).

## Regra de herança 
Quando um nível superior de uma permissão é concedido, os níveis inferiores são habilitados automaticamente. Com isso, para definir o atributo `valorPermissao`, a sequência binária é convertida para um **número decimal**, desconsiderando os zeros à esquerda. Essa conversão garante a seguinte hierarquia de acesso:

`CRUD-PTA` > `CRUD-TA` > `CRUD-A` > `R-PTA`

| Permissão | Binário (7 bits) | Valor Decimal | Escopo de Acesso |
| :--- | :---: | :---: | :--- |
| **CRUD-PTA** | `1111111` | `1111111` | Controle total sobre dados do projeto e componentes. |
| **CRUD-TA** | `1111011` | `1111011` | Controle total apenas sobre tarefas e anotações. |
| **CRUD-A** | `1111001` | `1111001` | Controle total apenas sobre anotações. |
| **R-PTA** | `0100111` | `100111` | Apenas leitura do projeto e seus componentes. |
