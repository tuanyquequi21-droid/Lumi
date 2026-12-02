# LUMI

Primeira estrutura web responsiva do LUMI.

## O que já está nesta primeira entrega
- Autenticação de responsáveis com Supabase Auth (cadastro e login por e-mail/senha).
- Sessão persistente no navegador.
- Criação inicial de família pela função `create_family`.
- Cadastro do perfil infantil associado à família.
- Painel separado em Aprendizagem, Proteção, Relatórios e Configurações.
- Configurações de voz, lembretes e armazenamento de transcrições (desativado por padrão).
- PWA básico para instalação pelo navegador.

## Configuração
O cliente usa a URL do projeto e a chave publishable do Supabase. A chave publishable é própria para cliente público; nunca colocar service_role ou secret key no frontend.

## Limitações desta etapa
A interface de painel e autenticação está conectada ao banco, mas a experiência conversacional por voz, análise contextual de proteção, relatórios derivados de atividades e testes reais de isolamento entre famílias ainda precisam ser implementados e validados. Não usar como sistema de proteção já operacional até concluir esses testes.

## Publicação
Ativar GitHub Pages para a branch `main`, pasta raiz. Depois, cadastrar a URL publicada em Supabase Authentication → URL Configuration → Redirect URLs conforme o endereço final.
