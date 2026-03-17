# Documentação de Integração Backend - SmartCart (Lista de Compras)

Este documento descreve a estrutura do sistema atual (frontend em Angular) e fornece as especificações necessárias para a construção de um backend em **Java Spring Boot v4+**.

## Visão Geral do Sistema

O SmartCart é um aplicativo de lista de compras organizado hierarquicamente. A estrutura de dados principal é:

1. **Usuário (User)**: Autenticado via Google (Firebase Auth).
2. **Estabelecimento (Establishment)**: Locais de compra (ex: Supermercado Extra, Assaí). Pertence a um usuário.
3. **Lista de Compras (ShoppingList)**: Listas específicas dentro de um estabelecimento (ex: Churrasco, Compras do Mês).
4. **Item (ShoppingItem)**: Produtos dentro de uma lista de compras.
5. **Categoria (Category)**: Categorias de listas (ex: Mercado, Construção). Atualmente mockadas no frontend, mas podem ser migradas para o backend.

## Modelagem de Dados (Entidades)

### 1. User (Usuário)
Gerenciado pelo Firebase Auth, mas você pode querer uma tabela no banco para dados adicionais.
- `id` (String/UUID) - ID do Firebase (UID)
- `email` (String)
- `name` (String)
- `photoUrl` (String)

### 2. Establishment (Estabelecimento)
- `id` (String/UUID) - Chave Primária
- `name` (String) - Nome do local
- `userId` (String) - Chave Estrangeira (UID do Firebase)
- `createdAt` (Timestamp)

### 3. ShoppingList (Lista de Compras)
- `id` (String/UUID) - Chave Primária
- `establishmentId` (String/UUID) - Chave Estrangeira
- `name` (String) - Nome da lista
- `categoryId` (String) - ID da categoria (pode ser enum ou tabela separada)
- `status` (Enum: 'OPEN', 'FINISHED')
- `totalValue` (Decimal) - Total de itens comprados
- `totalExpectedValue` (Decimal) - Total de todos os itens
- `createdAt` (Timestamp)

### 4. ShoppingItem (Item da Lista)
- `id` (String/UUID) - Chave Primária
- `listId` (String/UUID) - Chave Estrangeira
- `name` (String) - Nome do produto
- `quantity` (Integer) - Quantidade
- `unitPrice` (Decimal) - Preço unitário
- `totalPrice` (Decimal) - Preço total (quantity * unitPrice)
- `previousPrice` (Decimal, Nullable) - Preço anterior (para histórico/economia)
- `purchased` (Boolean) - Status de compra (marcado/desmarcado)
- `createdAt` (Timestamp)

---

## Endpoints da API REST (Proposta)

Todas as rotas devem ser protegidas exigindo um token JWT do Firebase no header `Authorization: Bearer <token>`.

### Estabelecimentos
- `GET /api/establishments` - Lista todos os estabelecimentos do usuário logado.
- `POST /api/establishments` - Cria um novo estabelecimento.
- `PUT /api/establishments/{id}` - Atualiza o nome do estabelecimento.
- `DELETE /api/establishments/{id}` - Deleta o estabelecimento e todas as suas listas.

### Listas de Compras
- `GET /api/establishments/{estId}/lists` - Lista as listas de um estabelecimento.
- `POST /api/establishments/{estId}/lists` - Cria uma nova lista.
- `PUT /api/establishments/{estId}/lists/{listId}` - Atualiza nome e categoria da lista.
- `PATCH /api/establishments/{estId}/lists/{listId}/status` - Altera o status ('OPEN'/'FINISHED').
- `DELETE /api/establishments/{estId}/lists/{listId}` - Deleta a lista e seus itens.

### Itens da Lista
- `GET /api/establishments/{estId}/lists/{listId}/items` - Lista os itens de uma lista.
- `POST /api/establishments/{estId}/lists/{listId}/items` - Adiciona um item.
- `PUT /api/establishments/{estId}/lists/{listId}/items/{itemId}` - Atualiza um item (nome, qtd, preço). O backend deve gerenciar a lógica de salvar o `previousPrice` se o `unitPrice` for alterado.
- `PATCH /api/establishments/{estId}/lists/{listId}/items/{itemId}/toggle` - Alterna o status `purchased`.
- `DELETE /api/establishments/{estId}/lists/{listId}/items/{itemId}` - Remove um item.

---

## Prompt para IAs (Claude, Cursor, ChatGPT, DeepSeek)

Copie e cole o texto abaixo na sua IA de preferência para gerar o backend rapidamente:

```text
Atue como um Desenvolvedor Java Sênior especialista em Spring Boot v4+ e arquitetura RESTful.

Preciso construir o backend para um aplicativo de Lista de Compras (SmartCart). O frontend já está pronto em Angular e atualmente usa mock data no localStorage. O sistema usa Firebase Authentication para login de usuários (Google).

A estrutura hierárquica dos dados é:
User (Firebase UID) -> Establishment (Estabelecimento) -> ShoppingList (Lista) -> ShoppingItem (Item).

Por favor, gere o código completo para um projeto Spring Boot v4+ com as seguintes especificações:

1. **Tecnologias**: Java 21+, Spring Boot 3.x (equivalente moderno), Spring Data JPA, Hibernate, PostgreSQL (ou H2 para dev), Spring Security (para validação do token JWT do Firebase), Lombok, MapStruct (opcional, para DTOs).

2. **Entidades JPA**:
   - `Establishment`: id (UUID), name (String), userId (String - UID do Firebase), createdAt (Instant). Relacionamento OneToMany com ShoppingList.
   - `ShoppingList`: id (UUID), name (String), categoryId (String), status (Enum: OPEN, FINISHED), totalValue (BigDecimal), totalExpectedValue (BigDecimal), createdAt (Instant). Relacionamento ManyToOne com Establishment e OneToMany com ShoppingItem.
   - `ShoppingItem`: id (UUID), name (String), quantity (Integer), unitPrice (BigDecimal), totalPrice (BigDecimal), previousPrice (BigDecimal), purchased (Boolean), createdAt (Instant). Relacionamento ManyToOne com ShoppingList.

3. **Regras de Negócio Importantes**:
   - Os valores `totalValue` (soma de totalPrice dos itens comprados) e `totalExpectedValue` (soma de totalPrice de todos os itens) da `ShoppingList` devem ser recalculados e atualizados no banco sempre que um item for adicionado, atualizado, deletado ou tiver seu status `purchased` alterado.
   - Na entidade `ShoppingItem`, quando houver um PUT para atualizar o `unitPrice`, o valor antigo do `unitPrice` deve ser salvo na coluna `previousPrice` (se for diferente do novo valor).
   - O campo `totalPrice` do item é sempre `quantity * unitPrice`.

4. **Segurança**:
   - Configure o Spring Security como Resource Server para validar o token JWT emitido pelo Firebase Authentication.
   - Todos os endpoints devem extrair o `userId` (UID) do token JWT.
   - Garanta que um usuário só possa acessar, modificar ou deletar `Establishments` que pertençam ao seu `userId`.

5. **Controllers (Endpoints REST)**:
   - Crie os controllers seguindo as boas práticas REST para CRUD de Establishments, Lists (aninhadas em Establishments) e Items (aninhados em Lists).
   - Use DTOs para Request e Response.

Por favor, forneça:
- O arquivo `pom.xml` ou `build.gradle` com as dependências.
- A configuração do `application.yml` (banco de dados e Firebase JWT).
- O código das Entidades, Repositories, Services, Controllers e Configuração de Segurança.
```
