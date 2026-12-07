# Log de Recomendações para Evolução do Site

Data: 7 de dezembro de 2026

Este registro reúne melhorias observadas durante a implementação da internacionalização da home. As prioridades refletem impacto no usuário e dependências técnicas, não uma promessa de execução.

## Prioridade Alta

1. **Reprodução de vídeo e legendas reais**
   - Adicionar URLs de mídia e faixas de legenda por conteúdo/idioma, com `src`, idioma, rótulo e indicação de faixa padrão.
   - Implementar player com controles acessíveis e seleção de legendas; desabilitar opções não disponíveis para cada título.
   - Validar formato, disponibilidade, sincronização e fallback quando a faixa selecionada não existir.
   - Motivo: hoje “Assistir” abre a ficha e a preferência de legendas é apenas armazenada, sem mídia para reproduzir.

2. **Armazenar traduções junto ao catálogo**
   - Criar uma estrutura de traduções vinculada ao conteúdo para título, sinopse e demais metadados localizáveis.
   - Definir fallback por idioma e permitir editar traduções sem publicar novo bundle frontend.
   - Motivo: os mapas atuais no frontend resolvem o seed conhecido, mas novos títulos exigem alterações de código e rebuild.

## Prioridade Média

3. **Completar a localização dos metadados**
   - Traduzir descrições de séries/canais, categorias e demais textos editoriais quando houver versão aprovada.
   - Preservar nomes próprios, marcas e nomes de elenco quando não houver tradução apropriada.
   - Motivo: título e parte das sinopses já mudam, mas outros metadados ainda aparecem no idioma de origem.

4. **Automatizar cobertura i18n**
   - Adicionar teste que compare as chaves de todos os idiomas e falhe para entradas ausentes.
   - Adicionar testes para mudança de idioma sem recarga, persistência, título/sinopse do destaque e localização dos cards e da ficha.
   - Incluir testes de RTL e de conteúdo com fallback.
   - Motivo: evitar regressões como a sinopse e o título de The Walking Dead permanecerem fixos na home.

5. **Melhorar busca internacional**
   - Normalizar acentos e caixa, e verificar correspondência por título original e traduzido.
   - Motivo: facilitar buscas entre idiomas e grafias diferentes.

## Prioridade Contínua

6. **Revisão de acessibilidade e RTL**
   - Testar navegação completa por teclado e leitor de tela em todos os idiomas.
   - Conferir modais, alinhamento, overflow e rótulos longos em árabe e em telas móveis.
   - Motivo: mudar `dir` é necessário, mas a interface precisa ser verificada em fluxos reais e tamanhos variados.

7. **Manter o catálogo e a documentação sincronizados**
   - Definir quem revisa traduções e como novas entradas são aprovadas.
   - Documentar idiomas suportados e estado de disponibilidade de mídia/legendas por conteúdo.
   - Motivo: deixar claras as capacidades reais do serviço e reduzir descrições inconsistentes.
