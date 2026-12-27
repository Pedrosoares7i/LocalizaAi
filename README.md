# Localiza Aí

Aplicativo para encontrar lugares para comer perto de você — restaurantes, lanchonetes, bares, hamburguerias, pizzarias, cafeterias e mais.

## Status
MVP web (protótipo funcional) em `web/` com dados de exemplo.

## O que já existe
- Busca por nome/bairro/tag/categoria
- Filtros (categoria, aberto agora, entrega, distância)
- Ordenação (recomendados, avaliação, distância, mais avaliados)
- Cards de locais e modal de detalhes
- Ações rápidas: ver rota no mapa, WhatsApp, ligar
- Seções: destaques, como funciona, CTA para donos

## Documentação
- [Conceito e plano de MVP](docs/PRODUCT_SPEC.md)

## Rodar localmente
```bash
cd web
npm install
npm run dev
```
Acesse `http://localhost:3000`.

## Próximos passos sugeridos
1. Definir cidade/região de lançamento.
2. Escolher fonte de dados (Google Places / cadastro próprio).
3. Adicionar geolocalização real do usuário.
4. Criar página de detalhe por rota (`/lugar/[id]`).
5. Implementar cadastro de estabelecimentos e persistência (backend).
