# Simple Bloom Filter (TypeScript + NestJS + SWC)

Implementação simples e didática de um **Bloom Filter** em TypeScript dentro de um projeto **NestJS** compilado com **SWC** (compilador escrito em Rust).

## O que é um Bloom Filter?

Um Bloom Filter é uma estrutura de dados probabilística que ocupa pouquíssima memória e responde à pergunta: *"Eu já vi esse item antes?"*

- **`false`** → **Com 100% de certeza NÃO está no conjunto** (0% de falsos negativos)
- **`true`** → **Provavelmente está no conjunto** (sujeito a uma pequena taxa configurável de falsos positivos)
- **Sem remoção (`delete`)** → desligar um bit poderia afetar outros itens que compartilham a mesma posição

### Exemplo prático: 1.000.000 de usuários

Para `1.000.000` de usuários com taxa de falsos positivos de **1% (`0.01`)**:

| Métrica | Valor |
| :--- | :--- |
| Tamanho do array de bits (`m`) | `9.585.059` bits |
| Uso de memória (`Uint8Array`) | **~1,14 MB** |
| Quantidade de hashes (`k`) | `7` |

Em um fluxo real de consulta de usuários no backend, o Bloom Filter fica em memória na frente do banco de dados:
- Se `mightContain(username)` retornar `false`, você sabe imediatamente que o usuário não existe (**0 queries no banco**).
- Se retornar `true`, você consulta o banco para confirmar (garantindo 100% de precisão na API mesmo com ~1% de falsos positivos).

## Como funciona

Implementado em [`src/bloom-filter/bloom-filter.ts`](src/bloom-filter/bloom-filter.ts):

- **Armazenamento compacto de bits:** empacota 8 bits por byte em um `Uint8Array` usando operações bitwise (`index >>> 3` para o índice do byte e `index & 7` para a posição do bit dentro do byte).
- **Double Hashing:** usa dois hashes rápidos e não-criptográficos de 32 bits (**FNV-1a** e **djb2**) para gerar `k` posições via `(h1 + i * h2) % bitSize`, sem dependências externas.
- **Dimensionamento automático (`BloomFilter.fromCapacity`):**
  - `bitSize = Math.ceil((-expectedItems * Math.log(falsePositiveRate)) / Math.LN2 ** 2)`
  - `hashCount = Math.max(1, Math.round((bitSize / expectedItems) * Math.LN2))`

### Uso básico

```ts
import { BloomFilter } from './src/bloom-filter/bloom-filter';

const filter = BloomFilter.fromCapacity(1_000_000, 0.01);

filter.add('alice@example.com');

filter.mightContain('alice@example.com'); // true (provavelmente existe)
filter.mightContain('bob@example.com');   // false (com certeza não existe)
```

## Stack e configuração do SWC (Rust)

- **NestJS 10** + **TypeScript 5**
- **SWC (`@swc/core`, `@swc/cli`, `@swc/jest`)** para compilação e execução rápida de testes usando Rust por baixo dos panos, configurado em:
  - [`nest-cli.json`](nest-cli.json) (`"builder": "swc"`, `"typeCheck": true`)
  - [`.swcrc`](.swcrc) (suporte a TypeScript e metadados de decorators exigidos pelo NestJS)

## Como rodar

```bash
# Instalar dependências
npm install

# Rodar os testes unitários (Jest + @swc/jest)
npm test

# Compilar com SWC + checagem de tipos do TypeScript em paralelo
npm run build

# Iniciar o NestJS em modo watch
npm run start:dev
```

## Estrutura do projeto

```text
.
├── .swcrc                              # Configuração do SWC (compilador Rust) para decorators do NestJS
├── nest-cli.json                       # Configuração do Nest CLI com builder SWC + typeCheck
├── tsconfig.json                       # Opções do compilador TypeScript
├── package.json
└── src/
    ├── main.ts                         # Bootstrap do NestJS
    ├── app.module.ts                   # Módulo raiz do NestJS
    └── bloom-filter/
        ├── bloom-filter.ts             # Classe principal BloomFilter
        └── bloom-filter.spec.ts        # Testes unitários e medição empírica de falsos positivos
```
