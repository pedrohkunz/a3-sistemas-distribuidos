# a3-sistemas-distribuidos

## Pré-requisitos

- Docker e Docker Compose instalados

## Como rodar

1. Crie o arquivo `.env` na raiz do projeto a partir do exemplo:

   ```bash
   cp .env.example .env
   ```

2. Suba o container:

   ```bash
   docker compose up -d
   ```

3. A aplicação estará disponível em [http://localhost:3000](http://localhost:3000).

## Desenvolvimento

O código é montado como volume dentro do container e a aplicação roda com `nodemon`, então qualquer alteração nos arquivos do projeto reinicia o servidor automaticamente, sem precisar rebuildar a imagem.

Para acompanhar os logs:

```bash
docker compose logs -f
```

Para parar o container:

```bash
docker compose down
```
