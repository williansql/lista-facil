# Integração com Backend: Spring Boot 3.x

Este documento contém todas as informações necessárias para construir a API REST em Java com Spring Boot que servirá de backend para o aplicativo "Smart Cart BR" (Lista de Compras).

> **Nota sobre a versão:** O Spring Boot atualmente está na versão 3.x (que utiliza o Spring Framework 6+ e requer Java 17+). Acredito que você tenha se referido a essa versão mais recente e moderna do ecossistema.

---

## 1. Estrutura de Entidades e Banco de Dados

### `User` (Usuário)
- `id` (UUID) - Chave Primária
- `email` (String) - Único, Não nulo
- `password` (String) - Hash (BCrypt)
- `name` (String) - Opcional
- `createdAt` (LocalDateTime)

### `ShoppingList` (Lista de Compras)
- `id` (UUID) - Chave Primária
- `name` (String) - Não nulo
- `categoryId` (String) - Não nulo (ex: 'supermarket', 'pharmacy')
- `userId` (UUID) - Chave Estrangeira (Muitos para Um com User)
- `status` (Enum/String) - 'OPEN' ou 'FINISHED'
- `totalValue` (BigDecimal) - Valor total da lista
- `createdAt` (LocalDateTime)
- `items` (List<ShoppingItem>) - Relacionamento Um para Muitos

### `ShoppingItem` (Item da Lista)
- `id` (UUID) - Chave Primária
- `shoppingList` (ShoppingList) - Chave Estrangeira (Muitos para Um com ShoppingList)
- `name` (String) - Não nulo
- `quantity` (Integer) - Padrão 1
- `unitPrice` (BigDecimal) - Preço unitário
- `totalPrice` (BigDecimal) - quantity * unitPrice
- `purchased` (Boolean) - Padrão false
- `createdAt` (LocalDateTime)

---

## 2. Endpoints da API REST

Todas as requisições (exceto `/api/auth/**`) devem exigir um header `Authorization: Bearer <token_jwt>`.

### Autenticação
- `POST /api/auth/register`: Recebe `{ "email": "...", "password": "..." }`. Retorna o usuário criado e o token JWT.
- `POST /api/auth/login`: Recebe `{ "email": "...", "password": "..." }`. Retorna o token JWT.

### Listas de Compras (`/api/lists`)
- `GET /api/lists`: Retorna todas as listas do usuário logado.
- `GET /api/lists/{id}`: Retorna uma lista específica (com seus itens) do usuário logado.
- `POST /api/lists`: Cria uma lista. Payload: `{ "name": "...", "categoryId": "..." }`.
- `PUT /api/lists/{id}`: Atualiza a lista. Payload: `{ "name": "...", "categoryId": "..." }`.
- `PATCH /api/lists/{id}/status`: Atualiza o status. Payload: `{ "status": "FINISHED" }`.
- `DELETE /api/lists/{id}`: Deleta a lista e seus itens.

### Itens da Lista (`/api/lists/{listId}/items`)
- `POST /api/lists/{listId}/items`: Adiciona item. Payload: `{ "name": "...", "quantity": 1, "unitPrice": 10.50 }`.
- `PUT /api/lists/{listId}/items/{itemId}`: Atualiza item. Payload: `{ "name": "...", "quantity": 2, "unitPrice": 10.50 }`.
- `PATCH /api/lists/{listId}/items/{itemId}/toggle`: Alterna o status `purchased` (true/false).
- `DELETE /api/lists/{listId}/items/{itemId}`: Remove o item.

---

## 3. Prompt Mágico para IAs (Claude, GPT, Cursor, DeepSeek)

Copie o bloco abaixo e cole na sua IA favorita para gerar o backend completo instantaneamente:

```text
Atue como um Desenvolvedor Java Sênior especialista em Spring Boot 3, Spring Security, Spring Data JPA e REST APIs.

Preciso que você crie o código completo para um backend de um aplicativo de Listas de Compras ("Smart Cart BR"). 

**Stack Tecnológico:**
- Java 21
- Spring Boot 3.x
- Spring Data JPA (PostgreSQL)
- Spring Security com JWT (JSON Web Tokens)
- Lombok
- Bean Validation

**Regras de Negócio e Relacionamentos:**
1. Um `User` tem muitas `ShoppingList`.
2. Uma `ShoppingList` pertence a um `User` e tem muitos `ShoppingItem` (Cascade ALL, orphanRemoval = true).
3. O `totalPrice` de um `ShoppingItem` é sempre `quantity * unitPrice`.
4. O `totalValue` de uma `ShoppingList` é a soma do `totalPrice` de todos os seus itens. Isso deve ser atualizado automaticamente sempre que um item for adicionado, editado ou removido.

**Entidades (JPA):**
- `User`: id (UUID), email (String, unique), password (String, bcrypt), createdAt (LocalDateTime).
- `ShoppingList`: id (UUID), name (String), categoryId (String), user (ManyToOne), status (Enum: OPEN, FINISHED), totalValue (BigDecimal), createdAt (LocalDateTime), items (OneToMany).
- `ShoppingItem`: id (UUID), shoppingList (ManyToOne), name (String), quantity (Integer), unitPrice (BigDecimal), totalPrice (BigDecimal), purchased (Boolean), createdAt (LocalDateTime).

**Endpoints REST necessários:**
A API deve ter CORS configurado para permitir `*` (ou `http://localhost:4200` e `http://localhost:3000`) e os métodos GET, POST, PUT, PATCH, DELETE.

*Auth Controller (Público):*
- POST /api/auth/register -> Recebe {email, password}. Retorna {token, user}.
- POST /api/auth/login -> Recebe {email, password}. Retorna {token, user}.

*Shopping List Controller (Protegido por JWT, apenas dados do usuário logado):*
- GET /api/lists -> Lista todas as listas do usuário autenticado.
- GET /api/lists/{id} -> Detalhes da lista (incluindo itens).
- POST /api/lists -> Recebe {name, categoryId}. Cria com status OPEN e totalValue 0.
- PUT /api/lists/{id} -> Atualiza name e categoryId.
- PATCH /api/lists/{id}/status -> Recebe {status}. Atualiza o status da lista.
- DELETE /api/lists/{id} -> Exclui a lista.

*Shopping Item Controller (Protegido por JWT):*
- POST /api/lists/{listId}/items -> Recebe {name, quantity, unitPrice}. Adiciona item à lista e recalcula o totalValue da lista.
- PUT /api/lists/{listId}/items/{itemId} -> Atualiza {name, quantity, unitPrice}. Recalcula totalPrice do item e totalValue da lista.
- PATCH /api/lists/{listId}/items/{itemId}/toggle -> Inverte o valor de `purchased` (true/false).
- DELETE /api/lists/{listId}/items/{itemId} -> Remove o item e recalcula o totalValue da lista.

**O que você deve gerar:**
1. O arquivo `pom.xml` ou `build.gradle` com as dependências.
2. As classes de Entidade (`User`, `ShoppingList`, `ShoppingItem`).
3. Os Repositórios (Spring Data JPA).
4. Os DTOs de Request e Response.
5. Os Services (com a lógica de recálculo de totais e validação de dono da lista).
6. Os Controllers.
7. A configuração completa do Spring Security (SecurityConfig, JwtUtil, JwtAuthenticationFilter).
8. O arquivo `application.yml` com as configurações do banco e JWT.

Por favor, forneça o código bem estruturado, limpo e seguindo as melhores práticas do Spring Boot 3.
```
