# Localiza Aí — Conceito e MVP

## Visão
**Localiza Aí** é um app para ajudar pessoas a encontrarem rapidamente onde comer perto delas: restaurantes, lanchonetes, bares, hamburguerias, pizzarias, cafeterias e similares.

Proposta de valor: **"Bateu a fome? Localiza Aí."** — busca simples, informações confiáveis e ação rápida (ver rota, ligar ou chamar no WhatsApp).

## Problema
- Decidir onde comer toma tempo e depende de informações espalhadas (maps, redes sociais, indicação).
- Falta um catálogo local simples com filtros úteis: "aberto agora", "perto de mim", "entrega", "categoria".

## Público
- **Consumidor local**: quer achar um lugar para comer agora, perto, com boa avaliação.
- **Visitante**: está na cidade/bairro e não conhece as opções.
- **Dono de estabelecimento** (fase 2): quer cadastrar/atualizar seu local e receber contatos.

## MVP (Fase 1) — Base implementada
Funcionalidades já prototipadas no app web (`web/`):
- Busca por nome, categoria, bairro ou tag.
- Filtros: categoria, aberto agora, entrega, distância máxima.
- Ordenação: recomendados, melhor avaliação, mais próximos, mais avaliados.
- Lista de locais em cards com foto, nota, preço, distância, status e tags.
- Detalhe do local (modal): descrição, endereço, horário/status, contato, botão "Ver rota no mapa", WhatsApp e ligação.
- Seção de destaques.
- CTA para donos cadastrarem seu local.
- Dados mockados (exemplo) para validação da experiência.

## Fase 2 (próxima)
- **Dados reais**: integração com Google Places API / Foursquare ou backend próprio.
- **Geolocalização**: usar localização do usuário (com permissão) para distância real.
- **Página do local** (rota dedicada `/lugar/[id]`) com compartilhamento.
- **Cadastro de estabelecimentos** (painel do dono): criar/editar perfil, horário, fotos, cardápio/link.
- **Favoritos** e histórico (conta do usuário).
- **Avaliações/comentários** moderados.

## Fase 3
- Mapa interativo com pins.
- Recomendações personalizadas.
- Promoções/cupons.
- Reservas/pedidos (integração).
- PWA (instalável no celular) e/ou app mobile (React Native/Expo).
- Painel admin + analytics.

## Modelo de dados (sugestão)
**Place**
- id, name, categories[], description
- address, neighborhood, city, lat, lng
- rating, reviewsCount, priceLevel
- isOpen/openingHours, phone, whatsapp, website
- image/photos[], tags[], delivery, takeout, featured
- ownerId, createdAt, updatedAt

**User**
- id, name, email, role (user|owner|admin), favorites[]

**Review**
- id, placeId, userId, rating, comment, createdAt

## Métricas de sucesso (iniciais)
- Buscas realizadas / cliques em "Ver rota" / cliques em WhatsApp/ligar.
- Locais cadastrados (lado oferta).
- Retorno semanal de usuários.

## Decisões pendentes (definir com você)
1. **Plataforma inicial**: web responsivo/PWA ou app mobile nativo?
2. **Região de lançamento**: qual cidade/bairro primeiro?
3. **Fonte dos dados**: Google Places, cadastro manual, ou ambos?
4. **Conta de usuário**: necessário no MVP ou só navegação livre?
5. **Monetização**: destaque pago para estabelecimentos, assinatura, anúncios?
6. **Nome/identidade**: manter "Localiza Aí"?

## Como rodar a base
```bash
cd web
npm install
npm run dev
```
Abrir http://localhost:3000
