# Projetos DEV-JM

Ecossistema pessoal para organizar, testar e publicar seus mini projetos (Web Apps e downloads `.exe`/scripts) em um **Site Loja** hospedado gratuitamente no **GitHub Pages**.

## Atalhos de 1 clique (Windows)

- **`NOVO-PROJETO.bat`** — Cria automaticamente uma pasta pronta dentro de `projetos/` (Web App, Download ou Link Externo).
- **`PREVIA-LOCAL.bat`** — Faz o build e abre o Site Loja no navegador em `http://localhost:4173`.
- **`PUBLICAR.bat`** — Valida todos os projetos, confere tamanhos de arquivo, faz commit e envia para o GitHub (disparando o deploy automático do site).
- **`CONECTAR-GITHUB.bat`** — Conecta esta pasta local ao seu repositório no GitHub na primeira vez.

## Estrutura de pastas

```text
Projetos_DEV_JM/
├── projetos/          # Cada subpasta vira um card no Site Loja
│   ├── resize-image/  # Exemplo Web App
│   ├── moldure-image/ # Exemplo Web App
│   └── busca-global/  # Exemplo Download (.exe / .py / .zip)
├── site/              # Interface do Site Loja
├── scripts/           # Scripts de automação (build, publish, preview, new, connect)
└── .github/workflows/ # Publicação automática no GitHub Pages
```

## Como adicionar um mini projeto manualmente

Crie uma pasta em `projetos/<nome-do-projeto>/` com um arquivo `project.json`:

```json
{
  "name": "Meu App",
  "description": "Resumo curto exibido no card.",
  "type": "web",
  "category": "Utilidades",
  "version": "1.0.0",
  "tags": ["ferramenta", "web"],
  "icon": "grid",
  "featured": false,
  "published": true
}
```

### Tipos suportados (`type`)

1. **`"web"`** — Mini app HTML/CSS/JS puro **ou** projeto Vite/React (se tiver `package.json` com script `"build"`, o build compila automaticamente).
2. **`"download"`** — Executável `.exe`, `.zip` ou script:
   - **Arquivos até ~50 MB:** coloque na subpasta `download/` dentro do projeto.
   - **Arquivos acima de 50 MB:** suba em **GitHub Releases** (limite de 2 GB grátis) e cole o link direto no campo `"downloadUrl"` do `project.json`.
3. **`"external"`** — Link para um projeto hospedado fora (preencha `"externalUrl"`).

> **Dica:** Para trabalhar em rascunho sem exibir o projeto na loja ainda, defina `"published": false` no `project.json`. Você também pode colocar uma imagem `cover.png` (ou `.jpg`/`.webp`) na pasta do projeto para personalizar a capa do card.

## Como conectar no GitHub (primeira vez)

1. Crie um repositório vazio no GitHub (ex: `Projetos_DEV_JM`), sem marcar README ou `.gitignore`.
2. Dê dois cliques em **`CONECTAR-GITHUB.bat`** e cole a URL do repositório.
3. No GitHub, vá em **Settings → Pages → Build and deployment → Source** e escolha **GitHub Actions**.
4. A partir daí, sempre que clicar em **`PUBLICAR.bat`**, o site será atualizado automaticamente em ~1 minuto!
