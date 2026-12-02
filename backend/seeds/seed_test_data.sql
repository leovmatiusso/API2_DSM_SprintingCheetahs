-- Massa de demonstração para desenvolvimento e teste.
-- Execute depois do script.sql, selecionando o banco correto no cliente MySQL.
-- Pode ser executado novamente: atualiza os registros desta massa e não duplica.
-- Não cria times de Comercial ou Suporte: esses perfis não pertencem a times no sistema.
-- Contas adicionais usam a senha de desenvolvimento 123456.

-- Limpeza das tabelas temporárias de uma execução anterior desta sessão.
DROP TEMPORARY TABLE IF EXISTS tmp_seed_numbers;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_users;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_teams;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_sites;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_issues;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_projects;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_maintenance;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_actions;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_os;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_existing_projects;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_existing_maintenance;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_existing_os;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_project_status;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_maintenance_status;

-- Geração de números usados para montar as quantidades da massa de teste.
CREATE TEMPORARY TABLE tmp_seed_numbers (n INT PRIMARY KEY);
INSERT INTO tmp_seed_numbers (n) VALUES
(1),(2),(3),(4),(5),(6),(7),(8),(9),(10),
(11),(12),(13),(14),(15),(16),(17),(18),(19),(20),
(21),(22),(23),(24),(25),(26),(27),(28),(29),(30),
(31),(32),(33),(34),(35),(36),(37),(38),(39),(40),
(41),(42),(43),(44),(45),(46),(47),(48),(49),(50),
(51),(52),(53),(54),(55),(56),(57),(58),(59),(60),
(61),(62),(63),(64),(65),(66),(67),(68),(69),(70),
(71),(72),(73),(74),(75),(76),(77),(78),(79),(80),
(81),(82),(83),(84),(85),(86),(87),(88),(89),(90),
(91),(92),(93),(94),(95),(96),(97),(98),(99),(100);

-- Cadastro demonstrativo de usuários técnicos para compor as equipes.
CREATE TEMPORARY TABLE tmp_seed_users (
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL PRIMARY KEY,
  cargo VARCHAR(30) NOT NULL
);
INSERT INTO tmp_seed_users (nome, email, cargo) VALUES
('Camila Nogueira', 'camila.nogueira@altave.demo', 'software'),
('Rafael Mendes', 'rafael.mendes@altave.demo', 'software'),
('Bruno Azevedo', 'bruno.azevedo@altave.demo', 'software'),
('Lívia Rocha', 'livia.rocha@altave.demo', 'software'),
('Diego Martins', 'diego.martins@altave.demo', 'producao'),
('João Freitas', 'joao.freitas@altave.demo', 'producao'),
('Paula Ribeiro', 'paula.ribeiro@altave.demo', 'producao'),
('Tiago Lima', 'tiago.lima@altave.demo', 'producao'),
('Fernanda Alves', 'fernanda.alves@altave.demo', 'implantacao'),
('Lucas Barros', 'lucas.barros@altave.demo', 'implantacao'),
('Beatriz Carvalho', 'beatriz.carvalho@altave.demo', 'monitoramento'),
('André Santos', 'andre.santos@altave.demo', 'monitoramento');

-- Definição dos times, departamentos, responsáveis e integrantes.
CREATE TEMPORARY TABLE tmp_seed_teams (
  seq INT PRIMARY KEY,
  nome_time VARCHAR(100) NOT NULL,
  departamento VARCHAR(100) NOT NULL,
  responsavel_email VARCHAR(150) NOT NULL,
  membro_email VARCHAR(150) NOT NULL
);
INSERT INTO tmp_seed_teams (seq, nome_time, departamento, responsavel_email, membro_email) VALUES
(1, COALESCE((SELECT t.nome_time FROM time t WHERE t.departamento = 'software' AND t.nome_time IN ('Time Software', 'Software') ORDER BY (t.nome_time = 'Time Software') DESC LIMIT 1), 'Time Software'), 'software', 'software@empresa.com', 'software@empresa.com'),
(2, 'Núcleo de Integração OT', 'software', 'camila.nogueira@altave.demo', 'rafael.mendes@altave.demo'),
(3, 'Núcleo de Vídeo Analytics', 'software', 'bruno.azevedo@altave.demo', 'livia.rocha@altave.demo'),
(4, COALESCE((SELECT t.nome_time FROM time t WHERE t.departamento = 'producao' AND t.nome_time IN ('Time Produção', 'Produção') ORDER BY (t.nome_time = 'Time Produção') DESC LIMIT 1), 'Time Produção'), 'producao', 'producao@empresa.com', 'producao@empresa.com'),
(5, 'Equipe de Campo Offshore', 'producao', 'diego.martins@altave.demo', 'joao.freitas@altave.demo'),
(6, 'Equipe de Sistemas Térmicos', 'producao', 'paula.ribeiro@altave.demo', 'tiago.lima@altave.demo'),
(7, COALESCE((SELECT t.nome_time FROM time t WHERE t.departamento = 'implantacao' AND t.nome_time IN ('Time Implantação', 'Implantação') ORDER BY (t.nome_time = 'Time Implantação') DESC LIMIT 1), 'Time Implantação'), 'implantacao', 'implantacao@empresa.com', 'implantacao@empresa.com'),
(8, 'Equipe de Instalação Offshore', 'implantacao', 'fernanda.alves@altave.demo', 'lucas.barros@altave.demo'),
(9, COALESCE((SELECT t.nome_time FROM time t WHERE t.departamento = 'monitoramento' AND t.nome_time IN ('Time Monitoramento', 'Monitoramento') ORDER BY (t.nome_time = 'Time Monitoramento') DESC LIMIT 1), 'Time Monitoramento'), 'monitoramento', 'monitoramento@empresa.com', 'monitoramento@empresa.com'),
(10, 'Central de Monitoramento Remoto', 'monitoramento', 'beatriz.carvalho@altave.demo', 'andre.santos@altave.demo');

-- Locais fictícios usados nos projetos e nas manutenções.
CREATE TEMPORARY TABLE tmp_seed_sites (
  seq INT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL
);
INSERT INTO tmp_seed_sites (seq, nome) VALUES
(1, 'Plataforma P-74'),
(2, 'Plataforma P-75'),
(3, 'FPSO Cidade de Itaguaí'),
(4, 'FPSO Cidade de Maricá'),
(5, 'Terminal de Cabiúnas'),
(6, 'Terminal de Santos'),
(7, 'UPGN de Caraguatatuba'),
(8, 'Base Operacional de Macaé'),
(9, 'Plataforma P-76'),
(10, 'FPSO Cidade de Angra');

-- Tipos de ocorrências e atividades de manutenção do software de monitoramento.
CREATE TEMPORARY TABLE tmp_seed_issues (
  seq INT PRIMARY KEY,
  resumo VARCHAR(180) NOT NULL,
  tipo VARCHAR(30) NOT NULL,
  descricao TEXT NOT NULL
);
INSERT INTO tmp_seed_issues (seq, resumo, tipo, descricao) VALUES
(1, 'Alertas térmicos não aparecem no painel de operação', 'corretiva', 'Investigar por que eventos térmicos recebidos pela plataforma não são apresentados no painel. Revisar integração, regras de processamento e registro dos eventos.'),
(2, 'Interrupção na transmissão de eventos do perímetro norte', 'corretiva', 'A plataforma deixou de receber eventos do perímetro norte. Verificar conectividade do serviço, fila de mensagens e sincronização com o ambiente do cliente.'),
(3, 'Revisão preventiva dos serviços de monitoramento', 'preventiva', 'Revisar disponibilidade dos serviços, processamento das regras de vídeo, retenção dos registros e sincronismo de horário da plataforma.'),
(4, 'Ajuste das regras de detecção do acesso leste', 'adaptativa', 'Revisar os parâmetros de detecção do acesso leste com a equipe de operação, reduzir alertas indevidos e documentar a configuração validada.'),
(5, 'Atraso na atualização dos eventos do convés', 'corretiva', 'Os eventos do convés estão chegando com atraso ao painel. Analisar processamento, comunicação entre serviços e métricas de desempenho.');

-- Definição dos dez projetos demonstrativos e das atividades principais de cada um.
CREATE TEMPORARY TABLE tmp_seed_projects (
  seq INT PRIMARY KEY,
  nome VARCHAR(150) NOT NULL,
  sistema VARCHAR(100) NOT NULL,
  descricao TEXT NOT NULL,
  acao_a VARCHAR(120) NOT NULL,
  acao_b VARCHAR(120) NOT NULL
);
INSERT INTO tmp_seed_projects (seq, nome, sistema, descricao, acao_a, acao_b) VALUES
(1, 'Implantação da plataforma de monitoramento na Plataforma P-74', 'Plataforma Altave de monitoramento inteligente', 'Implantar a plataforma Altave para centralizar eventos de vídeo e apoiar a operação de segurança perimetral. Inclui configuração do ambiente, integração com as fontes de dados e validação com a sala de controle.', 'Configurar painéis e perfis de acesso', 'Validar integração e fluxo de eventos'),
(2, 'Configuração de análise térmica na Plataforma P-75', 'Software de análise térmica e eventos', 'Configurar no software as regras de análise térmica das áreas críticas, os limiares de alerta e o encaminhamento de eventos para a equipe responsável.', 'Ajustar regras de detecção térmica', 'Validar alertas com a operação'),
(3, 'Atualização da plataforma no FPSO Cidade de Itaguaí', 'Plataforma de monitoramento e analytics', 'Atualizar a plataforma, revisar compatibilidade das integrações e validar painéis, histórico de eventos e permissões junto à equipe do cliente.', 'Validar atualização e integrações', 'Treinar operadores nos novos painéis'),
(4, 'Expansão da cobertura de monitoramento no FPSO Cidade de Maricá', 'Software de monitoramento e vídeo analytics', 'Ampliar a configuração dos pontos monitorados na plataforma e ajustar as regras de análise para os acessos e áreas de circulação definidos pelo cliente.', 'Cadastrar novos pontos monitorados', 'Ajustar regras e zonas de interesse'),
(5, 'Integração de eventos no Terminal de Cabiúnas', 'Plataforma de integração de eventos', 'Integrar os eventos de vídeo à rotina de monitoramento do terminal, com validação de conectividade, classificação e encaminhamento dos alertas.', 'Mapear eventos e responsáveis', 'Validar fluxo de alertas ponta a ponta'),
(6, 'Implantação de monitoramento inteligente no Terminal de Santos', 'Plataforma Altave e análise de vídeo', 'Configurar a plataforma para apoiar o monitoramento dos píeres e áreas de transferência, incluindo regras para eventos em condições de baixa luminosidade.', 'Configurar regras para áreas operacionais', 'Validar painéis com a central'),
(7, 'Configuração de detecção perimetral na UPGN de Caraguatatuba', 'Software de detecção perimetral', 'Configurar zonas, regras e níveis de alerta do monitoramento perimetral conforme o fluxo operacional aprovado pela unidade.', 'Cadastrar zonas e níveis de alerta', 'Testar cenários com a equipe local'),
(8, 'Central de monitoramento integrada da Base de Macaé', 'Plataforma integrada de monitoramento', 'Consolidar eventos e fontes de vídeo na plataforma, preparar os painéis da central e orientar os operadores nos procedimentos de triagem.', 'Integrar fontes e organizar painéis', 'Capacitar operadores da central'),
(9, 'Monitoramento operacional da Plataforma P-76', 'Plataforma de monitoramento marítimo', 'Configurar o acompanhamento dos eventos do convés e acessos externos, validando regras de análise e disponibilidade das informações para a operação.', 'Ajustar regras para convés e acessos', 'Validar disponibilidade dos eventos'),
(10, 'Evolução do vídeo analytics no FPSO Cidade de Angra', 'Software de vídeo analytics', 'Revisar e evoluir as regras de análise, acompanhar os resultados com o cliente e documentar os parâmetros aprovados para as áreas controladas.', 'Revisar regras com a operação', 'Documentar parâmetros homologados');

-- Catálogo de ações usado para gerar ordens de serviço de manutenção.
CREATE TEMPORARY TABLE tmp_seed_actions (
  seq INT PRIMARY KEY,
  descricao VARCHAR(180) NOT NULL
);
INSERT INTO tmp_seed_actions (seq, descricao) VALUES
(1, 'Configurar perfil e permissões de acesso'),
(2, 'Validar integração e recebimento de eventos'),
(3, 'Revisar regras de análise e limiares'),
(4, 'Ajustar painel e filtros de monitoramento'),
(5, 'Reproduzir falha e analisar registros'),
(6, 'Aplicar correção ou atualização do serviço'),
(7, 'Executar teste funcional com o cliente'),
(8, 'Registrar evidências e orientar operadores');

-- Criação da lista de 50 manutenções e associação opcional a projetos.
CREATE TEMPORARY TABLE tmp_seed_maintenance (
  seq INT PRIMARY KEY,
  resumo VARCHAR(255) NOT NULL,
  tipo VARCHAR(30) NOT NULL,
  descricao TEXT NOT NULL,
  projeto_nome VARCHAR(150) NULL
);
INSERT INTO tmp_seed_maintenance (seq, resumo, tipo, descricao, projeto_nome)
SELECT n.n,
       CONCAT(i.resumo, ' — ', s.nome),
       i.tipo,
       i.descricao,
       CASE WHEN MOD(n.n, 2) = 0 THEN p.nome ELSE NULL END
  FROM tmp_seed_numbers n
  JOIN tmp_seed_sites s ON s.seq = FLOOR((n.n - 1) / 5) + 1
  JOIN tmp_seed_issues i ON i.seq = MOD(n.n - 1, 5) + 1
  LEFT JOIN tmp_seed_projects p ON p.seq = MOD(n.n - 1, 10) + 1
 WHERE n.n <= 50;

-- Preparação de 100 ordens de serviço: duas para cada projeto e uma ou duas
-- para cada manutenção, com responsáveis de time, prazos e diferentes status.
CREATE TEMPORARY TABLE tmp_seed_os (
  seq INT PRIMARY KEY,
  titulo VARCHAR(150) NOT NULL,
  descricao TEXT NOT NULL,
  os_status VARCHAR(30) NOT NULL,
  prioridade VARCHAR(20) NOT NULL,
  data_limite DATE NOT NULL,
  data_criacao DATETIME NOT NULL,
  projeto_nome VARCHAR(150) NULL,
  manutencao_resumo VARCHAR(255) NULL,
  time_nome VARCHAR(100) NOT NULL
);
-- Para cada grupo de OS, os primeiros registros representam itens em andamento,
-- depois vêm atividades concluídas e, por fim, itens ainda abertos/em validação.
-- O projeto/manutenção é marcado como concluído apenas quando todas as suas OS
-- relacionadas estão concluídas. Evita combinações impossíveis na demonstração.
INSERT INTO tmp_seed_os
  (seq, titulo, descricao, os_status, prioridade, data_limite, data_criacao,
   projeto_nome, manutencao_resumo, time_nome)
SELECT n.n,
       CASE WHEN n.n <= 20
         THEN CONCAT(CASE WHEN MOD(n.n, 2) = 1 THEN p.acao_a ELSE p.acao_b END, ' — ', p.nome)
         ELSE CONCAT(a.descricao, ' — ', m.resumo)
       END,
       CASE WHEN n.n <= 20
         THEN CONCAT('Atividade de implantação ou evolução da plataforma Altave para ', p.nome,
           '. Configurar e validar o software com a equipe do cliente; registrar evidências, pendências e orientação operacional.')
         ELSE CONCAT('Atividade de manutenção do software de monitoramento: ', m.resumo,
           '. Reproduzir a ocorrência, analisar registros e integrações, validar a correção com o cliente e documentar o resultado.')
       END,
       CASE
         WHEN (n.n <= 20 AND FLOOR((n.n - 1) / 2) IN (2, 5, 8))
           OR (n.n > 20 AND FLOOR((n.n - 21) / 2) + 1 IN (3, 7, 11, 15, 19, 23, 27, 31, 35, 39, 43, 47))
           THEN 'concluida'
         WHEN MOD(n.n, 5) = 0 THEN 'review'
         WHEN MOD(n.n, 5) = 1 THEN 'aberta'
         WHEN MOD(n.n, 5) = 2 THEN 'em andamento'
         WHEN MOD(n.n, 5) = 3 THEN 'teste'
         ELSE 'bloqueado'
       END,
       CASE MOD(n.n - 1, 4)
         WHEN 0 THEN 'baixa' WHEN 1 THEN 'media' WHEN 2 THEN 'alta' ELSE 'critica' END,
       DATE_ADD(CURDATE(), INTERVAL (MOD(n.n, 40) - 12) DAY),
       DATE_SUB(NOW(), INTERVAL (MOD(n.n - 1, 50)) DAY),
       CASE WHEN n.n <= 20 THEN p.nome ELSE NULL END,
       CASE WHEN n.n > 20 THEN m.resumo ELSE NULL END,
       t.nome_time
  FROM tmp_seed_numbers n
  LEFT JOIN tmp_seed_projects p ON n.n <= 20 AND p.seq = FLOOR((n.n - 1) / 2) + 1
  LEFT JOIN tmp_seed_maintenance m
    ON n.n > 20
   AND m.seq = CASE WHEN n.n - 20 <= 60
                    THEN FLOOR((n.n - 21) / 2) + 1
                    ELSE 30 + n.n - 80 END
  LEFT JOIN tmp_seed_actions a ON a.seq = MOD(n.n - 1, 8) + 1
  JOIN tmp_seed_teams t ON t.seq = MOD(n.n - 1, 10) + 1;

-- Cálculo prévio do status dos projetos com base nas ordens relacionadas.
-- O cancelamento é preservado; os demais status refletem o andamento das OS.
CREATE TEMPORARY TABLE tmp_seed_project_status (
  nome VARCHAR(150) PRIMARY KEY,
  status VARCHAR(20) NOT NULL
);
INSERT INTO tmp_seed_project_status (nome, status)
SELECT p.nome,
       CASE
         WHEN MOD(p.seq - 1, 4) = 3 THEN 'cancelado'
         WHEN COUNT(so.seq) = 0 THEN 'aberto'
         WHEN SUM(so.os_status <> 'concluida') > 0 THEN 'em_andamento'
         WHEN COUNT(so.seq) > 0 THEN 'concluido'
         ELSE 'aberto'
       END
  FROM tmp_seed_projects p
  LEFT JOIN tmp_seed_os so ON so.projeto_nome = p.nome
 GROUP BY p.seq, p.nome;

-- Cálculo prévio do status das manutenções com base nas ordens relacionadas.
CREATE TEMPORARY TABLE tmp_seed_maintenance_status (
  resumo VARCHAR(255) PRIMARY KEY,
  status VARCHAR(20) NOT NULL
);
INSERT INTO tmp_seed_maintenance_status (resumo, status)
SELECT m.resumo,
       CASE
         WHEN MOD(m.seq - 1, 4) = 3 THEN 'cancelada'
         WHEN COUNT(so.seq) = 0 THEN 'aberta'
         WHEN SUM(so.os_status <> 'concluida') = 0 THEN 'concluida'
         WHEN SUM(so.os_status IN ('em andamento', 'teste', 'review')) > 0 THEN 'em_andamento'
         ELSE 'aberta'
       END
  FROM tmp_seed_maintenance m
  LEFT JOIN tmp_seed_os so ON so.manutencao_resumo = m.resumo
 GROUP BY m.seq, m.resumo;

-- Identificação dos registros da massa já existentes para permitir reexecução.
CREATE TEMPORARY TABLE tmp_seed_existing_projects (nome VARCHAR(150) PRIMARY KEY);
INSERT INTO tmp_seed_existing_projects (nome)
SELECT p.nome FROM projetos p JOIN tmp_seed_projects s ON s.nome = p.nome;

CREATE TEMPORARY TABLE tmp_seed_existing_maintenance (resumo VARCHAR(255) PRIMARY KEY);
INSERT INTO tmp_seed_existing_maintenance (resumo)
SELECT m.resumo FROM manutencoes m JOIN tmp_seed_maintenance s ON s.resumo = m.resumo;

CREATE TEMPORARY TABLE tmp_seed_existing_os (titulo VARCHAR(150) PRIMARY KEY);
INSERT INTO tmp_seed_existing_os (titulo)
SELECT o.os_titulo FROM os o JOIN tmp_seed_os s ON s.titulo = o.os_titulo;

-- Identificação do usuário que ficará registrado como autor das alterações.
SET @app_actor_id = (SELECT id_usuario FROM usuarios WHERE email = 'admin@empresa.com' LIMIT 1);
SET @app_actor_email = (SELECT email FROM usuarios WHERE email = 'admin@empresa.com' LIMIT 1);

-- Início da transação: as inserções e atualizações da massa são aplicadas juntas.
START TRANSACTION;

-- Inserção dos usuários técnicos adicionais para responsáveis e membros dos times.
INSERT IGNORE INTO usuarios (nome, email, cargo, senha_hash, ativo, time_id)
SELECT nome, email, cargo,
       'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134',
       TRUE, NULL
  FROM tmp_seed_users;

-- Criação dos times demonstrativos, vinculando cada responsável pelo e-mail.
-- Comercial e Suporte continuam como perfis sem time, conforme o sistema.
INSERT IGNORE INTO time (nome_time, email_time, departamento, responsavel_id)
SELECT s.nome_time, NULL, s.departamento, u.id_usuario
  FROM tmp_seed_teams s
  JOIN usuarios u ON u.email = s.responsavel_email;

-- Atualização dos responsáveis e departamentos dos times já existentes na massa.
UPDATE time t
JOIN tmp_seed_teams s ON s.nome_time = t.nome_time
JOIN usuarios u ON u.email = s.responsavel_email
   SET t.departamento = s.departamento,
       t.responsavel_id = u.id_usuario
 WHERE t.id_time > 0;

-- Associação dos responsáveis e integrantes às respectivas equipes.
UPDATE usuarios u
JOIN tmp_seed_teams s ON u.email = s.responsavel_email OR u.email = s.membro_email
JOIN time t ON t.nome_time = s.nome_time
   SET u.time_id = t.id_time
 WHERE u.id_usuario > 0;

-- Atualização dos projetos demonstrativos já cadastrados.
UPDATE projetos p
JOIN tmp_seed_projects s ON s.nome = p.nome
JOIN tmp_seed_project_status ps ON ps.nome = s.nome
JOIN usuarios comercial ON comercial.email = 'comercial@empresa.com'
   SET p.tipo_sistema = s.sistema,
       p.descricao = s.descricao,
       p.responsavel_id = comercial.id_usuario,
       p.vendedor_id = comercial.id_usuario,
       p.status = ps.status,
       p.prioridade = CASE MOD(s.seq - 1, 4)
         WHEN 0 THEN 'baixa' WHEN 1 THEN 'media'
         WHEN 2 THEN 'alta' ELSE 'critica' END,
       p.data_limite = DATE_ADD(CURDATE(), INTERVAL (s.seq - 5) DAY)
 WHERE p.projeto_id > 0;

-- Inserção dos projetos que ainda não existirem no banco.
INSERT INTO projetos
  (nome, data_assinatura_contrato, data_implantacao, data_vencimento_contrato,
   data_limite, responsavel_id, vendedor_id, tipo_sistema, prioridade, descricao, status)
SELECT s.nome, DATE_SUB(CURDATE(), INTERVAL 90 DAY), DATE_ADD(CURDATE(), INTERVAL s.seq DAY),
       DATE_ADD(CURDATE(), INTERVAL 365 DAY), DATE_ADD(CURDATE(), INTERVAL (s.seq - 5) DAY),
       comercial.id_usuario, comercial.id_usuario, s.sistema,
       CASE MOD(s.seq - 1, 4) WHEN 0 THEN 'baixa' WHEN 1 THEN 'media' WHEN 2 THEN 'alta' ELSE 'critica' END,
       s.descricao,
       ps.status
  FROM tmp_seed_projects s
  JOIN tmp_seed_project_status ps ON ps.nome = s.nome
  JOIN usuarios comercial ON comercial.email = 'comercial@empresa.com'
  LEFT JOIN tmp_seed_existing_projects e ON e.nome = s.nome
 WHERE e.nome IS NULL;

-- Atualização das manutenções existentes, com responsável de Suporte,
-- prioridade, datas e vínculo ao projeto quando aplicável.
UPDATE manutencoes m
JOIN tmp_seed_maintenance s ON s.resumo = m.resumo
JOIN tmp_seed_maintenance_status ms ON ms.resumo = s.resumo
JOIN usuarios suporte ON suporte.email = 'suporte@empresa.com'
LEFT JOIN projetos p ON p.nome = s.projeto_nome
   SET m.tipo_manutencao = s.tipo,
       m.descricao_situacao = s.descricao,
       m.projeto_id = p.projeto_id,
       m.responsavel_id = suporte.id_usuario,
       m.status = ms.status,
       m.prioridade = CASE MOD(s.seq - 1, 4)
         WHEN 0 THEN 'baixa' WHEN 1 THEN 'media'
         WHEN 2 THEN 'alta' ELSE 'critica' END,
       m.data_inicio_problema = DATE_SUB(CURDATE(), INTERVAL s.seq DAY),
       m.data_limite = DATE_ADD(CURDATE(), INTERVAL (s.seq - 5) DAY)
 WHERE m.manutencao_id > 0;

-- Inserção das manutenções que ainda não existirem no banco.
INSERT INTO manutencoes
  (data_inicio_problema, tipo_manutencao, descricao_situacao, status, projeto_id,
   resumo, responsavel_id, data_limite, prioridade)
SELECT DATE_SUB(CURDATE(), INTERVAL s.seq DAY), s.tipo, s.descricao,
       ms.status,
       p.projeto_id, s.resumo, suporte.id_usuario,
       DATE_ADD(CURDATE(), INTERVAL (s.seq - 5) DAY),
       CASE MOD(s.seq - 1, 4) WHEN 0 THEN 'baixa' WHEN 1 THEN 'media' WHEN 2 THEN 'alta' ELSE 'critica' END
  FROM tmp_seed_maintenance s
  JOIN tmp_seed_maintenance_status ms ON ms.resumo = s.resumo
  JOIN usuarios suporte ON suporte.email = 'suporte@empresa.com'
  LEFT JOIN projetos p ON p.nome = s.projeto_nome
  LEFT JOIN tmp_seed_existing_maintenance e ON e.resumo = s.resumo
 WHERE e.resumo IS NULL;

-- Atualização das OS existentes, preservando seus vínculos com projeto ou manutenção.
UPDATE os o
JOIN tmp_seed_os s ON s.titulo = o.os_titulo
JOIN usuarios admin ON admin.email = 'admin@empresa.com'
JOIN time t ON t.nome_time = s.time_nome
LEFT JOIN projetos p ON p.nome = s.projeto_nome
LEFT JOIN manutencoes m ON m.resumo = s.manutencao_resumo
   SET o.os_descricao = s.descricao,
       o.os_status = s.os_status,
       o.prioridade = s.prioridade,
       o.data_limite = s.data_limite,
       o.data_criacao = s.data_criacao,
       o.id_criador = admin.id_usuario,
       o.id_time_responsavel = t.id_time,
       o.projeto_id = p.projeto_id,
       o.manutencao_id = m.manutencao_id
 WHERE o.os_id > 0;

-- Inserção das ordens de serviço que ainda não existirem no banco.
INSERT INTO os
  (os_titulo, os_descricao, os_status, prioridade, data_limite, id_criador,
   id_time_responsavel, projeto_id, manutencao_id, data_criacao)
SELECT s.titulo, s.descricao, s.os_status, s.prioridade, s.data_limite,
       admin.id_usuario, t.id_time, p.projeto_id, m.manutencao_id, s.data_criacao
  FROM tmp_seed_os s
  JOIN usuarios admin ON admin.email = 'admin@empresa.com'
  JOIN time t ON t.nome_time = s.time_nome
  LEFT JOIN projetos p ON p.nome = s.projeto_nome
  LEFT JOIN manutencoes m ON m.resumo = s.manutencao_resumo
  LEFT JOIN tmp_seed_existing_os e ON e.titulo = s.titulo
 WHERE e.titulo IS NULL;

-- Confirma a transação e informa os totais preparados pelo seed.
COMMIT;

SELECT 'Seed de demonstração aplicado: 10 times, 12 usuários técnicos adicionais, 10 projetos, 50 manutenções e 100 OS.' AS resultado;
