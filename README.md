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

## LUMI Kids (primeira versão funcional)
- Aplicativo infantil em `kids.html`, separado da área dos responsáveis.
- Conexão por QR Code ou código temporário de seis dígitos; ambos representam o mesmo acesso.
- O acesso é de uso único, expira em 15 minutos e cria uma sessão do dispositivo por até 30 dias.
- A API `lumi-kids-api` valida o responsável, o perfil e a sessão; tentativas de pareamento têm limite por IP.
- A criança pode consultar rotinas, concluir tarefas e fazer desafios iniciais de leitura, matemática e curiosidades.
- O token infantil fica no dispositivo conectado; sair remove o token local.
- A imagem definitiva do personagem Lumi ainda deve ser adicionada; a interface atual usa um símbolo ilustrativo temporário.

### Testes obrigatórios antes de uso com criança
1. Gerar acesso no painel e conectar por QR Code.
2. Repetir a conexão digitando o código manualmente.
3. Confirmar que o código não funciona uma segunda vez e expira após 15 minutos.
4. Confirmar que usuários de outras famílias não conseguem gerar ou usar o acesso.
5. Confirmar que a sessão infantil não acessa dados de outra família.
6. Testar em Android/Chrome, iOS/Safari e desktop; a leitura da câmera depende do navegador, mas o código manual permanece disponível.
