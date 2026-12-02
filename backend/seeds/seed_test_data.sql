-- =====================================================
-- MASSA DE DEMONSTRAÇÃO (desenvolvimento e testes)
-- Execute DEPOIS do script.sql, no mesmo banco (USE API2).
-- Senha de todas as contas criadas aqui: 123456

SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'os' AND COLUMN_NAME = 'os_status'
      AND COLUMN_TYPE LIKE '%''verificacao''%') = 0,
  'ALTER TABLE os MODIFY COLUMN os_status ENUM(''aberta'', ''em andamento'', ''concluida'', ''teste'', ''bloqueado'', ''review'', ''verificacao'') NOT NULL DEFAULT ''aberta''',
  'DO 0');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'os' AND COLUMN_NAME = 'os_resumo') = 0,
  'ALTER TABLE os ADD COLUMN os_resumo VARCHAR(500) NULL AFTER os_descricao',
  'DO 0');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS os_verificacoes (
  verificacao_id INT PRIMARY KEY AUTO_INCREMENT,
  os_id INT NOT NULL,
  resultado ENUM('aprovada', 'reprovada') NOT NULL,
  justificativa TEXT NULL,
  usuario_id INT NULL,
  data_criacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_os_verificacoes_os (os_id, data_criacao),
  CONSTRAINT fk_verificacao_os FOREIGN KEY (os_id) REFERENCES os(os_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_verificacao_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id_usuario)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Autor registrado no histórico de auditoria (triggers).
SET @app_actor_id = (SELECT id_usuario FROM usuarios WHERE email = 'admin@empresa.com' LIMIT 1);
SET @app_actor_email = 'admin@empresa.com';

-- -----------------------------------------------------
-- 2. Identificação da massa (atual e da versão antiga do seed)
-- -----------------------------------------------------
DROP TEMPORARY TABLE IF EXISTS tmp_seed_projetos;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_manutencoes;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_times;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_os;
CREATE TEMPORARY TABLE tmp_seed_projetos (nome VARCHAR(150) PRIMARY KEY);
CREATE TEMPORARY TABLE tmp_seed_manutencoes (resumo VARCHAR(255) PRIMARY KEY);
CREATE TEMPORARY TABLE tmp_seed_times (nome VARCHAR(100) PRIMARY KEY);

INSERT IGNORE INTO tmp_seed_projetos (nome) VALUES
  ('Monitoramento perimetral do Terminal de Cabiúnas'),
  ('Vigilância por aeróstato no FPSO Cidade de Itaguaí'),
  ('Câmeras térmicas na Plataforma P-74'),
  ('Monitoramento de píeres no Terminal de Santos'),
  ('Detecção perimetral na UPGN de Caraguatatuba'),
  ('Vigilância do convés no FPSO Cidade de Maricá'),
  ('Central de monitoramento integrada da Base de Macaé'),
  ('Monitoramento da sonda NS-42 na Bacia de Santos'),
  ('Expansão de cobertura na Plataforma P-75'),
  ('Torre de observação no Porto do Açu'),
  ('Implantação da plataforma de monitoramento na Plataforma P-74'),
  ('Configuração de análise térmica na Plataforma P-75'),
  ('Atualização da plataforma no FPSO Cidade de Itaguaí'),
  ('Expansão da cobertura de monitoramento no FPSO Cidade de Maricá'),
  ('Integração de eventos no Terminal de Cabiúnas'),
  ('Implantação de monitoramento inteligente no Terminal de Santos'),
  ('Configuração de detecção perimetral na UPGN de Caraguatatuba'),
  ('Central de monitoramento integrada da Base de Macaé'),
  ('Monitoramento operacional da Plataforma P-76'),
  ('Evolução do vídeo analytics no FPSO Cidade de Angra');
INSERT IGNORE INTO tmp_seed_manutencoes (resumo) VALUES
  ('Câmera térmica da torre 2 sem imagem — Cabiúnas'),
  ('Revisão semestral das torres — Cabiúnas'),
  ('Falsos alarmes de intrusão no acesso norte — Cabiúnas'),
  ('Perda de enlace de vídeo do aeróstato — Itaguaí'),
  ('Inspeção do envelope do aeróstato — Itaguaí'),
  ('Alarmes de temperatura atrasados — P-74'),
  ('Novas zonas térmicas para o módulo de compressão — P-74'),
  ('Lentes com maresia nas câmeras do convés — P-74'),
  ('Câmera do píer 1 desalinhada após ventania — Santos'),
  ('Servidor de gravação sem espaço — Terminal de São Sebastião'),
  ('Instabilidade no painel da central — Plataforma P-66'),
  ('Treinamento de novos operadores — Terminal de São Sebastião'),
  ('Integração com novo supervisório — Cabiúnas');
INSERT IGNORE INTO tmp_seed_manutencoes (resumo)
SELECT resumo FROM manutencoes WHERE resumo LIKE 'Alertas térmicos não aparecem no painel de operação — %'
   OR resumo LIKE 'Interrupção na transmissão de eventos do perímetro norte — %'
   OR resumo LIKE 'Revisão preventiva dos serviços de monitoramento — %'
   OR resumo LIKE 'Ajuste das regras de detecção do acesso leste — %'
   OR resumo LIKE 'Atraso na atualização dos eventos do convés — %';
INSERT IGNORE INTO tmp_seed_times (nome) VALUES
  ('Núcleo de Integração OT'),
  ('Núcleo de Vídeo Analytics'),
  ('Montagem de Aeróstatos e Torres'),
  ('Integração de Sensores'),
  ('Instalação Offshore'),
  ('Instalação Onshore'),
  ('Equipe de Campo Offshore'),
  ('Equipe de Sistemas Térmicos'),
  ('Equipe de Instalação Offshore'),
  ('Central de Monitoramento Remoto');

-- -----------------------------------------------------
-- 3. Limpeza da massa anterior
-- -----------------------------------------------------
START TRANSACTION;

-- O.S. dos projetos/manutenções da massa (verificações, equipamentos e anexos saem em cascata).
DELETE o FROM os o JOIN projetos p ON p.projeto_id = o.projeto_id JOIN tmp_seed_projetos s ON s.nome = p.nome;
DELETE o FROM os o JOIN manutencoes m ON m.manutencao_id = o.manutencao_id JOIN tmp_seed_manutencoes s ON s.resumo = m.resumo;
-- O.S. criadas por usuários de demonstração (necessário para removê-los).
DELETE o FROM os o JOIN usuarios u ON u.id_usuario = o.id_criador WHERE u.email LIKE '%@altave.demo';

DELETE m FROM manutencoes m JOIN tmp_seed_manutencoes s ON s.resumo = m.resumo;
DELETE p FROM projetos p JOIN tmp_seed_projetos s ON s.nome = p.nome;

UPDATE usuarios u JOIN time t ON t.id_time = u.time_id JOIN tmp_seed_times s ON s.nome = t.nome_time
   SET u.time_id = NULL WHERE u.id_usuario > 0;
-- historico_os referencia o time sem ON DELETE: mantém o registro, sem o vínculo.
UPDATE historico_os h JOIN time t ON t.id_time = h.id_time_responsavel JOIN tmp_seed_times s ON s.nome = t.nome_time
   SET h.id_time_responsavel = NULL WHERE h.historico_id > 0;
DELETE t FROM time t JOIN tmp_seed_times s ON s.nome = t.nome_time;
DELETE FROM usuarios WHERE email LIKE '%@altave.demo';

COMMIT;

-- -----------------------------------------------------
-- 4. Usuários (senha 123456)
-- -----------------------------------------------------
START TRANSACTION;

INSERT INTO usuarios (nome, email, cargo, senha_hash, ativo, time_id) VALUES
  ('Patrícia Andrade', 'patricia.andrade@altave.demo', 'gestor', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Marina Costa', 'marina.costa@altave.demo', 'comercial', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Ricardo Tavares', 'ricardo.tavares@altave.demo', 'comercial', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Helena Prado', 'helena.prado@altave.demo', 'comercial', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Gustavo Pires', 'gustavo.pires@altave.demo', 'suporte', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Larissa Monteiro', 'larissa.monteiro@altave.demo', 'suporte', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Camila Nogueira', 'camila.nogueira@altave.demo', 'software', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Rafael Mendes', 'rafael.mendes@altave.demo', 'software', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Eduardo Kenji', 'eduardo.kenji@altave.demo', 'software', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Bruno Azevedo', 'bruno.azevedo@altave.demo', 'software', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Lívia Rocha', 'livia.rocha@altave.demo', 'software', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Diego Martins', 'diego.martins@altave.demo', 'producao', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('João Freitas', 'joao.freitas@altave.demo', 'producao', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Paula Ribeiro', 'paula.ribeiro@altave.demo', 'producao', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Tiago Lima', 'tiago.lima@altave.demo', 'producao', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Fernanda Alves', 'fernanda.alves@altave.demo', 'implantacao', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Lucas Barros', 'lucas.barros@altave.demo', 'implantacao', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Otávio Reis', 'otavio.reis@altave.demo', 'implantacao', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Sabrina Moura', 'sabrina.moura@altave.demo', 'implantacao', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('Beatriz Carvalho', 'beatriz.carvalho@altave.demo', 'monitoramento', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL),
  ('André Santos', 'andre.santos@altave.demo', 'monitoramento', 'scrypt:3e15643b6efea99e9c5e8337224ce6da:43e47af515c456c9d3b79e35b4fdc214145daafddf9db3433785dad3ac8574ee1711a04a1f71e882413e0d2a4e95d52bfbf0a0f22cd1ecfc4f717f8737821134', TRUE, NULL);

-- -----------------------------------------------------
-- 5. Times: novos times com líder e integrantes vinculados ao seu time
-- -----------------------------------------------------
INSERT INTO time (nome_time, email_time, departamento, responsavel_id) VALUES
  ('Núcleo de Integração OT', NULL, 'software', (SELECT id_usuario FROM usuarios WHERE email = 'camila.nogueira@altave.demo')),
  ('Núcleo de Vídeo Analytics', NULL, 'software', (SELECT id_usuario FROM usuarios WHERE email = 'bruno.azevedo@altave.demo')),
  ('Montagem de Aeróstatos e Torres', NULL, 'producao', (SELECT id_usuario FROM usuarios WHERE email = 'diego.martins@altave.demo')),
  ('Integração de Sensores', NULL, 'producao', (SELECT id_usuario FROM usuarios WHERE email = 'paula.ribeiro@altave.demo')),
  ('Instalação Offshore', NULL, 'implantacao', (SELECT id_usuario FROM usuarios WHERE email = 'fernanda.alves@altave.demo')),
  ('Instalação Onshore', NULL, 'implantacao', (SELECT id_usuario FROM usuarios WHERE email = 'otavio.reis@altave.demo'));

UPDATE usuarios SET time_id = (SELECT id_time FROM time WHERE nome_time = 'Time Software')
 WHERE email IN ('software@empresa.com');
UPDATE usuarios SET time_id = (SELECT id_time FROM time WHERE nome_time = 'Núcleo de Integração OT')
 WHERE email IN ('camila.nogueira@altave.demo', 'rafael.mendes@altave.demo', 'eduardo.kenji@altave.demo');
UPDATE usuarios SET time_id = (SELECT id_time FROM time WHERE nome_time = 'Núcleo de Vídeo Analytics')
 WHERE email IN ('bruno.azevedo@altave.demo', 'livia.rocha@altave.demo');
UPDATE usuarios SET time_id = (SELECT id_time FROM time WHERE nome_time = 'Time Produção')
 WHERE email IN ('producao@empresa.com');
UPDATE usuarios SET time_id = (SELECT id_time FROM time WHERE nome_time = 'Montagem de Aeróstatos e Torres')
 WHERE email IN ('diego.martins@altave.demo', 'joao.freitas@altave.demo');
UPDATE usuarios SET time_id = (SELECT id_time FROM time WHERE nome_time = 'Integração de Sensores')
 WHERE email IN ('paula.ribeiro@altave.demo', 'tiago.lima@altave.demo');
UPDATE usuarios SET time_id = (SELECT id_time FROM time WHERE nome_time = 'Time Implantação')
 WHERE email IN ('implantacao@empresa.com');
UPDATE usuarios SET time_id = (SELECT id_time FROM time WHERE nome_time = 'Instalação Offshore')
 WHERE email IN ('fernanda.alves@altave.demo', 'lucas.barros@altave.demo');
UPDATE usuarios SET time_id = (SELECT id_time FROM time WHERE nome_time = 'Instalação Onshore')
 WHERE email IN ('otavio.reis@altave.demo', 'sabrina.moura@altave.demo');
UPDATE usuarios SET time_id = (SELECT id_time FROM time WHERE nome_time = 'Time Monitoramento')
 WHERE email IN ('monitoramento@empresa.com', 'beatriz.carvalho@altave.demo', 'andre.santos@altave.demo');

-- -----------------------------------------------------
-- 6. Projetos (vendedor = responsável comercial)
-- -----------------------------------------------------
INSERT INTO projetos
  (nome, data_assinatura_contrato, data_implantacao, data_vencimento_contrato, data_limite,
   responsavel_id, vendedor_id, tipo_sistema, prioridade, status, descricao, data_criacao) VALUES
  ('Monitoramento perimetral do Terminal de Cabiúnas', DATE_ADD(CURDATE(), INTERVAL -240 DAY), DATE_ADD(CURDATE(), INTERVAL -150 DAY), DATE_ADD(CURDATE(), INTERVAL 490 DAY), DATE_ADD(CURDATE(), INTERVAL -140 DAY),
   (SELECT id_usuario FROM usuarios WHERE email = 'marina.costa@altave.demo'), (SELECT id_usuario FROM usuarios WHERE email = 'marina.costa@altave.demo'),
   'Sistema de Torres', 'alta', 'concluido',
   'Objetivo:\nMonitorar 24 h o perímetro do terminal com torres de câmeras e análise de vídeo.\n\nEscopo e entregas:\nFornecimento de 3 torres com câmeras ópticas e térmicas, instalação, configuração da plataforma e treinamento.\n\nObservações:\nContrato com suporte e manutenção por 24 meses.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -240 DAY), '10:30:00')),
  ('Vigilância por aeróstato no FPSO Cidade de Itaguaí', DATE_ADD(CURDATE(), INTERVAL -210 DAY), DATE_ADD(CURDATE(), INTERVAL -120 DAY), DATE_ADD(CURDATE(), INTERVAL 520 DAY), DATE_ADD(CURDATE(), INTERVAL -110 DAY),
   (SELECT id_usuario FROM usuarios WHERE email = 'ricardo.tavares@altave.demo'), (SELECT id_usuario FROM usuarios WHERE email = 'ricardo.tavares@altave.demo'),
   'Sistema de Embarcação', 'critica', 'concluido',
   'Objetivo:\nAmpliar a consciência situacional no entorno do FPSO com aeróstato e câmeras de longo alcance.\n\nEscopo e entregas:\nAeróstato cativo com câmera estabilizada, estação de solo, integração com o centro de controle e operação assistida.\n\nObservações:\nOperação sujeita à janela meteorológica para lançamento do aeróstato.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -210 DAY), '10:30:00')),
  ('Câmeras térmicas na Plataforma P-74', DATE_ADD(CURDATE(), INTERVAL -180 DAY), DATE_ADD(CURDATE(), INTERVAL -95 DAY), DATE_ADD(CURDATE(), INTERVAL 550 DAY), DATE_ADD(CURDATE(), INTERVAL -90 DAY),
   (SELECT id_usuario FROM usuarios WHERE email = 'helena.prado@altave.demo'), (SELECT id_usuario FROM usuarios WHERE email = 'helena.prado@altave.demo'),
   'Sistema de Sonda', 'media', 'concluido',
   'Objetivo:\nDetectar pontos quentes e presença humana em áreas classificadas da plataforma.\n\nEscopo e entregas:\nCâmeras térmicas certificadas, cabeamento, configuração de alarmes de temperatura e treinamento da equipe de bordo.\n\nObservações:\nInstalação feita durante a parada programada da plataforma.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -180 DAY), '10:30:00')),
  ('Monitoramento de píeres no Terminal de Santos', DATE_ADD(CURDATE(), INTERVAL -120 DAY), DATE_ADD(CURDATE(), INTERVAL 10 DAY), DATE_ADD(CURDATE(), INTERVAL 610 DAY), DATE_ADD(CURDATE(), INTERVAL 30 DAY),
   (SELECT id_usuario FROM usuarios WHERE email = 'comercial@empresa.com'), (SELECT id_usuario FROM usuarios WHERE email = 'comercial@empresa.com'),
   'Sistema de Torres', 'alta', 'em_andamento',
   'Objetivo:\nMonitorar a movimentação nos píeres e áreas de transferência, inclusive à noite.\n\nEscopo e entregas:\n4 torres com câmeras ópticas e térmicas, enlace de rádio, configuração de regras e painel para a central.\n\nObservações:\nCliente pediu prioridade para os píeres 1 e 2.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -120 DAY), '10:30:00')),
  ('Detecção perimetral na UPGN de Caraguatatuba', DATE_ADD(CURDATE(), INTERVAL -95 DAY), DATE_ADD(CURDATE(), INTERVAL 20 DAY), DATE_ADD(CURDATE(), INTERVAL 635 DAY), DATE_ADD(CURDATE(), INTERVAL 25 DAY),
   (SELECT id_usuario FROM usuarios WHERE email = 'marina.costa@altave.demo'), (SELECT id_usuario FROM usuarios WHERE email = 'marina.costa@altave.demo'),
   'Sistema de Torres', 'media', 'em_andamento',
   'Objetivo:\nDetectar intrusões na cerca perimetral da unidade de gás.\n\nEscopo e entregas:\nSensores de movimento, câmeras ópticas, zonas de detecção por trecho de cerca e integração com o alarme da unidade.\n\nObservações:\nÁrea com restrição de acesso: equipe precisa de integração de SMS antes de entrar.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -95 DAY), '10:30:00')),
  ('Vigilância do convés no FPSO Cidade de Maricá', DATE_ADD(CURDATE(), INTERVAL -80 DAY), DATE_ADD(CURDATE(), INTERVAL 30 DAY), DATE_ADD(CURDATE(), INTERVAL 650 DAY), DATE_ADD(CURDATE(), INTERVAL 35 DAY),
   (SELECT id_usuario FROM usuarios WHERE email = 'ricardo.tavares@altave.demo'), (SELECT id_usuario FROM usuarios WHERE email = 'ricardo.tavares@altave.demo'),
   'Sistema de Embarcação', 'critica', 'em_andamento',
   'Objetivo:\nAcompanhar acessos ao convés e áreas de risco do FPSO com análise de vídeo.\n\nEscopo e entregas:\nCâmeras no convés e nos acessos externos, regras de EPI e permanência, painel para a sala de controle.\n\nObservações:\nEmbarque das equipes depende de vaga no voo para a unidade.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -80 DAY), '10:30:00')),
  ('Central de monitoramento integrada da Base de Macaé', DATE_ADD(CURDATE(), INTERVAL -60 DAY), DATE_ADD(CURDATE(), INTERVAL 40 DAY), DATE_ADD(CURDATE(), INTERVAL 670 DAY), DATE_ADD(CURDATE(), INTERVAL 45 DAY),
   (SELECT id_usuario FROM usuarios WHERE email = 'helena.prado@altave.demo'), (SELECT id_usuario FROM usuarios WHERE email = 'helena.prado@altave.demo'),
   'Sistema de Torres', 'baixa', 'em_andamento',
   'Objetivo:\nCentralizar na Base de Macaé o vídeo e os alarmes das unidades atendidas.\n\nEscopo e entregas:\nConfiguração da plataforma multiunidade, painéis da central, perfis de acesso e capacitação dos operadores.\n\nObservações:\nCentral funciona em turnos de 12 h; treinamento deve cobrir os dois turnos.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -60 DAY), '10:30:00')),
  ('Monitoramento da sonda NS-42 na Bacia de Santos', DATE_ADD(CURDATE(), INTERVAL -20 DAY), DATE_ADD(CURDATE(), INTERVAL 60 DAY), DATE_ADD(CURDATE(), INTERVAL 710 DAY), DATE_ADD(CURDATE(), INTERVAL 70 DAY),
   (SELECT id_usuario FROM usuarios WHERE email = 'marina.costa@altave.demo'), (SELECT id_usuario FROM usuarios WHERE email = 'marina.costa@altave.demo'),
   'Sistema de Sonda', 'media', 'aberto',
   'Objetivo:\nMonitorar acessos e áreas críticas da sonda de perfuração.\n\nEscopo e entregas:\nLevantamento técnico, câmeras ópticas e térmicas, configuração da plataforma e treinamento.\n\nObservações:\nAguardando liberação do cliente para a visita técnica.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -20 DAY), '10:30:00')),
  ('Expansão de cobertura na Plataforma P-75', DATE_ADD(CURDATE(), INTERVAL -7 DAY), DATE_ADD(CURDATE(), INTERVAL 90 DAY), DATE_ADD(CURDATE(), INTERVAL 720 DAY), DATE_ADD(CURDATE(), INTERVAL 95 DAY),
   (SELECT id_usuario FROM usuarios WHERE email = 'comercial@empresa.com'), (SELECT id_usuario FROM usuarios WHERE email = 'comercial@empresa.com'),
   'Sistema de Sonda', 'baixa', 'aberto',
   'Objetivo:\nAmpliar a cobertura de câmeras para os novos módulos da plataforma.\n\nEscopo e entregas:\nProjeto executivo, câmeras adicionais e atualização das regras na plataforma.\n\nObservações:\nContrato recém-assinado; O.S. serão abertas após a reunião de kickoff.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -7 DAY), '10:30:00')),
  ('Torre de observação no Porto do Açu', DATE_ADD(CURDATE(), INTERVAL -150 DAY), NULL, DATE_ADD(CURDATE(), INTERVAL 580 DAY), DATE_ADD(CURDATE(), INTERVAL -30 DAY),
   (SELECT id_usuario FROM usuarios WHERE email = 'ricardo.tavares@altave.demo'), (SELECT id_usuario FROM usuarios WHERE email = 'ricardo.tavares@altave.demo'),
   'Sistema de Torres', 'media', 'cancelado',
   'Objetivo:\nInstalar uma torre de observação para o pátio de contêineres.\n\nEscopo e entregas:\nTorre de 30 m com câmeras de longo alcance e enlace de rádio até a sala de controle.\n\nObservações:\nProjeto cancelado pelo cliente após revisão de orçamento.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -150 DAY), '10:30:00'));

-- -----------------------------------------------------
-- 7. Manutenções (responsável = usuário de suporte)
-- -----------------------------------------------------
INSERT INTO manutencoes
  (resumo, tipo_manutencao, status, prioridade, data_inicio_problema, data_limite,
   projeto_id, responsavel_id, descricao_situacao, data_criacao) VALUES
  ('Câmera térmica da torre 2 sem imagem — Cabiúnas', 'corretiva', 'concluida', 'alta', DATE_ADD(CURDATE(), INTERVAL -100 DAY), DATE_ADD(CURDATE(), INTERVAL -90 DAY),
   (SELECT projeto_id FROM projetos WHERE nome = 'Monitoramento perimetral do Terminal de Cabiúnas'),
   (SELECT id_usuario FROM usuarios WHERE email = 'gustavo.pires@altave.demo'),
   'Problema:\nA câmera térmica da torre 2 parou de enviar imagem para a plataforma.\n\nImpacto para o cliente:\nTrecho leste do perímetro ficou sem cobertura térmica durante a noite.\n\nObservações:\nCliente informou queda de energia na véspera.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -99 DAY), '08:15:00')),
  ('Revisão semestral das torres — Cabiúnas', 'preventiva', 'concluida', 'baixa', DATE_ADD(CURDATE(), INTERVAL -40 DAY), DATE_ADD(CURDATE(), INTERVAL -20 DAY),
   (SELECT projeto_id FROM projetos WHERE nome = 'Monitoramento perimetral do Terminal de Cabiúnas'),
   (SELECT id_usuario FROM usuarios WHERE email = 'larissa.monteiro@altave.demo'),
   'Problema:\nRevisão preventiva prevista em contrato para as 3 torres.\n\nImpacto para o cliente:\nSem impacto: manutenção programada com o cliente.\n\nObservações:\nExecutar fora do horário de carregamento de navios.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -40 DAY), '08:15:00')),
  ('Falsos alarmes de intrusão no acesso norte — Cabiúnas', 'adaptativa', 'em_andamento', 'media', DATE_ADD(CURDATE(), INTERVAL -12 DAY), DATE_ADD(CURDATE(), INTERVAL 9 DAY),
   (SELECT projeto_id FROM projetos WHERE nome = 'Monitoramento perimetral do Terminal de Cabiúnas'),
   (SELECT id_usuario FROM usuarios WHERE email = 'gustavo.pires@altave.demo'),
   'Problema:\nVegetação e animais estão gerando alarmes de intrusão no acesso norte.\n\nImpacto para o cliente:\nOperadores da central estão ignorando alarmes por excesso de falsos positivos.\n\nObservações:\nCliente enviou gravações de exemplo.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -11 DAY), '08:15:00')),
  ('Perda de enlace de vídeo do aeróstato — Itaguaí', 'corretiva', 'concluida', 'critica', DATE_ADD(CURDATE(), INTERVAL -70 DAY), DATE_ADD(CURDATE(), INTERVAL -60 DAY),
   (SELECT projeto_id FROM projetos WHERE nome = 'Vigilância por aeróstato no FPSO Cidade de Itaguaí'),
   (SELECT id_usuario FROM usuarios WHERE email = 'larissa.monteiro@altave.demo'),
   'Problema:\nO vídeo do aeróstato cai a cada poucos minutos.\n\nImpacto para o cliente:\nSala de controle sem visão do entorno do FPSO durante as quedas.\n\nObservações:\nOcorre principalmente com vento acima de 20 nós.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -70 DAY), '08:15:00')),
  ('Inspeção do envelope do aeróstato — Itaguaí', 'preventiva', 'em_andamento', 'media', DATE_ADD(CURDATE(), INTERVAL -6 DAY), DATE_ADD(CURDATE(), INTERVAL 14 DAY),
   (SELECT projeto_id FROM projetos WHERE nome = 'Vigilância por aeróstato no FPSO Cidade de Itaguaí'),
   (SELECT id_usuario FROM usuarios WHERE email = 'gustavo.pires@altave.demo'),
   'Problema:\nInspeção periódica do envelope e do cabo de amarração.\n\nImpacto para o cliente:\nAeróstato fica recolhido durante a inspeção.\n\nObservações:\nProgramar com o cliente a janela de recolhimento.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -6 DAY), '08:15:00')),
  ('Alarmes de temperatura atrasados — P-74', 'corretiva', 'concluida', 'alta', DATE_ADD(CURDATE(), INTERVAL -55 DAY), DATE_ADD(CURDATE(), INTERVAL -45 DAY),
   (SELECT projeto_id FROM projetos WHERE nome = 'Câmeras térmicas na Plataforma P-74'),
   (SELECT id_usuario FROM usuarios WHERE email = 'larissa.monteiro@altave.demo'),
   'Problema:\nOs alarmes de temperatura chegam ao supervisório com até 2 minutos de atraso.\n\nImpacto para o cliente:\nResposta da brigada a pontos quentes fica atrasada.\n\nObservações:\nAtraso começou após atualização do servidor do cliente.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -54 DAY), '08:15:00')),
  ('Novas zonas térmicas para o módulo de compressão — P-74', 'evolutiva', 'em_andamento', 'media', DATE_ADD(CURDATE(), INTERVAL -25 DAY), DATE_ADD(CURDATE(), INTERVAL 6 DAY),
   (SELECT projeto_id FROM projetos WHERE nome = 'Câmeras térmicas na Plataforma P-74'),
   (SELECT id_usuario FROM usuarios WHERE email = 'gustavo.pires@altave.demo'),
   'Problema:\nCliente pediu monitoramento térmico do novo módulo de compressão.\n\nImpacto para o cliente:\nMódulo novo opera sem monitoramento térmico.\n\nObservações:\nPode exigir uma câmera térmica adicional.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -24 DAY), '08:15:00')),
  ('Lentes com maresia nas câmeras do convés — P-74', 'preventiva', 'aberta', 'baixa', DATE_ADD(CURDATE(), INTERVAL -3 DAY), DATE_ADD(CURDATE(), INTERVAL 20 DAY),
   (SELECT projeto_id FROM projetos WHERE nome = 'Câmeras térmicas na Plataforma P-74'),
   (SELECT id_usuario FROM usuarios WHERE email = 'larissa.monteiro@altave.demo'),
   'Problema:\nAcúmulo de sal nas lentes está reduzindo a nitidez das câmeras do convés.\n\nImpacto para o cliente:\nImagens com baixa nitidez prejudicam a análise de vídeo.\n\nObservações:\nAguardando programação de embarque.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -2 DAY), '08:15:00')),
  ('Câmera do píer 1 desalinhada após ventania — Santos', 'corretiva', 'em_andamento', 'media', DATE_ADD(CURDATE(), INTERVAL -4 DAY), DATE_ADD(CURDATE(), INTERVAL 3 DAY),
   (SELECT projeto_id FROM projetos WHERE nome = 'Monitoramento de píeres no Terminal de Santos'),
   (SELECT id_usuario FROM usuarios WHERE email = 'gustavo.pires@altave.demo'),
   'Problema:\nA câmera do píer 1 ficou desalinhada após a ventania da última semana.\n\nImpacto para o cliente:\nParte da área de atracação ficou fora do enquadramento.\n\nObservações:\nTorre faz parte da implantação em andamento.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -4 DAY), '08:15:00')),
  ('Servidor de gravação sem espaço — Terminal de São Sebastião', 'corretiva', 'concluida', 'alta', DATE_ADD(CURDATE(), INTERVAL -30 DAY), DATE_ADD(CURDATE(), INTERVAL -25 DAY),
   NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'larissa.monteiro@altave.demo'),
   'Problema:\nO servidor de gravação atingiu 100% do disco e parou de gravar.\n\nImpacto para o cliente:\nPerda de gravações de 6 horas na área de tancagem.\n\nObservações:\nCliente legado, sem projeto cadastrado no sistema.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -30 DAY), '08:15:00')),
  ('Instabilidade no painel da central — Plataforma P-66', 'corretiva', 'aberta', 'media', DATE_ADD(CURDATE(), INTERVAL -2 DAY), DATE_ADD(CURDATE(), INTERVAL 10 DAY),
   NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'gustavo.pires@altave.demo'),
   'Problema:\nO painel da central fica lento e às vezes não carrega as câmeras.\n\nImpacto para o cliente:\nOperadores precisam recarregar a página várias vezes por turno.\n\nObservações:\nCliente legado, sem projeto cadastrado no sistema.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -1 DAY), '08:15:00')),
  ('Treinamento de novos operadores — Terminal de São Sebastião', 'adaptativa', 'cancelada', 'baixa', DATE_ADD(CURDATE(), INTERVAL -50 DAY), DATE_ADD(CURDATE(), INTERVAL -20 DAY),
   NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'larissa.monteiro@altave.demo'),
   'Problema:\nCliente pediu treinamento para novos operadores da central.\n\nImpacto para o cliente:\nSem impacto operacional.\n\nObservações:\nCancelada pelo cliente: o treinamento foi feito internamente.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -50 DAY), '08:15:00')),
  ('Integração com novo supervisório — Cabiúnas', 'evolutiva', 'cancelada', 'media', DATE_ADD(CURDATE(), INTERVAL -35 DAY), DATE_ADD(CURDATE(), INTERVAL -5 DAY),
   (SELECT projeto_id FROM projetos WHERE nome = 'Monitoramento perimetral do Terminal de Cabiúnas'),
   (SELECT id_usuario FROM usuarios WHERE email = 'gustavo.pires@altave.demo'),
   'Problema:\nCliente planejava trocar o supervisório e pediu a integração dos alarmes.\n\nImpacto para o cliente:\nSem impacto até a troca do supervisório.\n\nObservações:\nCancelada: o cliente adiou a troca do supervisório para o próximo ano.',
   TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -35 DAY), '08:15:00'));

-- -----------------------------------------------------
-- 8. Ordens de serviço
-- -----------------------------------------------------
CREATE TEMPORARY TABLE tmp_seed_os (
  titulo VARCHAR(150) PRIMARY KEY,
  descricao TEXT NOT NULL,
  resumo VARCHAR(500) NULL,
  os_status VARCHAR(20) NOT NULL,
  prioridade VARCHAR(10) NOT NULL,
  data_limite DATE NOT NULL,
  data_criacao DATETIME NOT NULL,
  time_nome VARCHAR(100) NOT NULL,
  criador_email VARCHAR(150) NOT NULL,
  projeto_nome VARCHAR(150) NULL,
  manutencao_resumo VARCHAR(255) NULL
);
INSERT INTO tmp_seed_os
  (titulo, descricao, resumo, os_status, prioridade, data_limite, data_criacao,
   time_nome, criador_email, projeto_nome, manutencao_resumo) VALUES
  ('Montar e testar kit de câmeras — Cabiúnas',
   'Montar o kit de câmeras ópticas e térmicas, executar testes de bancada e emitir o checklist de qualidade.',
   'Montagem concluída e testada em bancada. Todos os itens passaram no checklist de qualidade; números de série registrados e kit liberado para expedição.',
   'concluida', 'alta', DATE_ADD(CURDATE(), INTERVAL -210 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -230 DAY), '09:00:00'),
   'Integração de Sensores', 'marina.costa@altave.demo',
   'Monitoramento perimetral do Terminal de Cabiúnas', NULL),
  ('Instalar estrutura e câmeras em campo — Cabiúnas',
   'Instalar a estrutura, as câmeras e o enlace de comunicação no local, com testes de alimentação e conectividade.',
   'Instalação concluída em campo, com alinhamento das câmeras, testes de enlace e alimentação. Termo de aceite assinado pelo responsável do cliente.',
   'concluida', 'alta', DATE_ADD(CURDATE(), INTERVAL -185 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -215 DAY), '09:00:00'),
   'Instalação Onshore', 'marina.costa@altave.demo',
   'Monitoramento perimetral do Terminal de Cabiúnas', NULL),
  ('Configurar plataforma e regras de detecção — Cabiúnas',
   'Cadastrar câmeras na plataforma, definir zonas de interesse, regras de detecção e perfis de acesso dos operadores.',
   'Configuração aplicada e validada com a operação do cliente. Regras de detecção, perfis de acesso e integrações testados; parâmetros documentados.',
   'concluida', 'media', DATE_ADD(CURDATE(), INTERVAL -175 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -205 DAY), '09:00:00'),
   'Núcleo de Vídeo Analytics', 'marina.costa@altave.demo',
   'Monitoramento perimetral do Terminal de Cabiúnas', NULL),
  ('Integrar eventos ao sistema de alarmes do terminal — Cabiúnas',
   'Integrar os eventos da plataforma ao sistema do cliente e validar o fluxo de alarmes ponta a ponta.',
   'Configuração aplicada e validada com a operação do cliente. Regras de detecção, perfis de acesso e integrações testados; parâmetros documentados.',
   'concluida', 'media', DATE_ADD(CURDATE(), INTERVAL -165 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -200 DAY), '09:00:00'),
   'Núcleo de Integração OT', 'marina.costa@altave.demo',
   'Monitoramento perimetral do Terminal de Cabiúnas', NULL),
  ('Montar aeróstato e estação de solo — Itaguaí',
   'Montar o aeróstato, a estação de solo e o sistema de amarração; realizar o teste de estanqueidade.',
   'Montagem concluída e testada em bancada. Todos os itens passaram no checklist de qualidade; números de série registrados e kit liberado para expedição.',
   'concluida', 'critica', DATE_ADD(CURDATE(), INTERVAL -175 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -205 DAY), '09:00:00'),
   'Montagem de Aeróstatos e Torres', 'ricardo.tavares@altave.demo',
   'Vigilância por aeróstato no FPSO Cidade de Itaguaí', NULL),
  ('Instalar estação de solo a bordo — Itaguaí',
   'Embarcar e instalar a estação de solo, fazer o primeiro lançamento e testar o enlace de vídeo.',
   'Instalação concluída em campo, com alinhamento das câmeras, testes de enlace e alimentação. Termo de aceite assinado pelo responsável do cliente.',
   'concluida', 'critica', DATE_ADD(CURDATE(), INTERVAL -150 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -180 DAY), '09:00:00'),
   'Instalação Offshore', 'ricardo.tavares@altave.demo',
   'Vigilância por aeróstato no FPSO Cidade de Itaguaí', NULL),
  ('Configurar vídeo e alarmes da embarcação — Itaguaí',
   'Configurar o stream de vídeo, as regras de aproximação de embarcações e os alarmes para a sala de controle.',
   'Configuração aplicada e validada com a operação do cliente. Regras de detecção, perfis de acesso e integrações testados; parâmetros documentados.',
   'concluida', 'alta', DATE_ADD(CURDATE(), INTERVAL -130 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -160 DAY), '09:00:00'),
   'Núcleo de Vídeo Analytics', 'ricardo.tavares@altave.demo',
   'Vigilância por aeróstato no FPSO Cidade de Itaguaí', NULL),
  ('Integrar eventos ao centro de controle — Itaguaí',
   'Enviar os eventos de aproximação ao sistema supervisório do cliente e validar com a operação.',
   'Configuração aplicada e validada com a operação do cliente. Regras de detecção, perfis de acesso e integrações testados; parâmetros documentados.',
   'concluida', 'alta', DATE_ADD(CURDATE(), INTERVAL -120 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -150 DAY), '09:00:00'),
   'Núcleo de Integração OT', 'ricardo.tavares@altave.demo',
   'Vigilância por aeróstato no FPSO Cidade de Itaguaí', NULL),
  ('Montar e testar kit de câmeras — P-74',
   'Montar o kit de câmeras ópticas e térmicas, executar testes de bancada e emitir o checklist de qualidade.',
   'Montagem concluída e testada em bancada. Todos os itens passaram no checklist de qualidade; números de série registrados e kit liberado para expedição.',
   'concluida', 'alta', DATE_ADD(CURDATE(), INTERVAL -150 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -170 DAY), '09:00:00'),
   'Integração de Sensores', 'helena.prado@altave.demo',
   'Câmeras térmicas na Plataforma P-74', NULL),
  ('Instalar estrutura e câmeras em campo — P-74',
   'Instalar a estrutura, as câmeras e o enlace de comunicação no local, com testes de alimentação e conectividade.',
   'Instalação concluída em campo, com alinhamento das câmeras, testes de enlace e alimentação. Termo de aceite assinado pelo responsável do cliente.',
   'concluida', 'alta', DATE_ADD(CURDATE(), INTERVAL -125 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -155 DAY), '09:00:00'),
   'Instalação Offshore', 'helena.prado@altave.demo',
   'Câmeras térmicas na Plataforma P-74', NULL),
  ('Configurar plataforma e regras de detecção — P-74',
   'Cadastrar câmeras na plataforma, definir zonas de interesse, regras de detecção e perfis de acesso dos operadores.',
   'Configuração aplicada e validada com a operação do cliente. Regras de detecção, perfis de acesso e integrações testados; parâmetros documentados.',
   'concluida', 'media', DATE_ADD(CURDATE(), INTERVAL -115 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -145 DAY), '09:00:00'),
   'Núcleo de Vídeo Analytics', 'helena.prado@altave.demo',
   'Câmeras térmicas na Plataforma P-74', NULL),
  ('Integrar alarmes térmicos ao supervisório — P-74',
   'Integrar os eventos da plataforma ao sistema do cliente e validar o fluxo de alarmes ponta a ponta.',
   'Configuração aplicada e validada com a operação do cliente. Regras de detecção, perfis de acesso e integrações testados; parâmetros documentados.',
   'concluida', 'media', DATE_ADD(CURDATE(), INTERVAL -105 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -140 DAY), '09:00:00'),
   'Núcleo de Integração OT', 'helena.prado@altave.demo',
   'Câmeras térmicas na Plataforma P-74', NULL),
  ('Montar torres de câmeras — Santos',
   'Montar as 4 torres com câmeras e caixas de proteção e executar o teste de bancada.',
   'Montagem concluída e testada em bancada. Todos os itens passaram no checklist de qualidade; números de série registrados e kit liberado para expedição.',
   'concluida', 'alta', DATE_ADD(CURDATE(), INTERVAL -80 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -115 DAY), '09:00:00'),
   'Montagem de Aeróstatos e Torres', 'comercial@empresa.com',
   'Monitoramento de píeres no Terminal de Santos', NULL),
  ('Instalar torres nos píeres 1 e 2 — Santos',
   'Instalar as torres dos píeres 1 e 2, alinhar as câmeras e testar o enlace de rádio.',
   NULL,
   'review', 'alta', DATE_ADD(CURDATE(), INTERVAL -10 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -75 DAY), '09:00:00'),
   'Instalação Onshore', 'comercial@empresa.com',
   'Monitoramento de píeres no Terminal de Santos', NULL),
  ('Instalar torres nos píeres 3 e 4 — Santos',
   'Instalar as torres dos píeres 3 e 4 e concluir o cabeamento até a sala técnica.',
   NULL,
   'em andamento', 'media', DATE_ADD(CURDATE(), INTERVAL 12 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -30 DAY), '09:00:00'),
   'Instalação Onshore', 'comercial@empresa.com',
   'Monitoramento de píeres no Terminal de Santos', NULL),
  ('Configurar regras noturnas de detecção — Santos',
   'Configurar as regras de detecção com baixa luminosidade e validar com imagens noturnas.',
   NULL,
   'verificacao', 'alta', DATE_ADD(CURDATE(), INTERVAL 5 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -25 DAY), '09:00:00'),
   'Núcleo de Vídeo Analytics', 'comercial@empresa.com',
   'Monitoramento de píeres no Terminal de Santos', NULL),
  ('Criar painel da central de segurança — Santos',
   'Montar o painel com mapa dos píeres, câmeras e alarmes para a central de segurança do terminal.',
   NULL,
   'aberta', 'baixa', DATE_ADD(CURDATE(), INTERVAL 25 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -5 DAY), '09:00:00'),
   'Time Software', 'comercial@empresa.com',
   'Monitoramento de píeres no Terminal de Santos', NULL),
  ('Preparar sensores e câmeras do perímetro — Caraguatatuba',
   'Configurar e testar em bancada os sensores de movimento e as câmeras do perímetro.',
   'Montagem concluída e testada em bancada. Todos os itens passaram no checklist de qualidade; números de série registrados e kit liberado para expedição.',
   'concluida', 'media', DATE_ADD(CURDATE(), INTERVAL -60 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -90 DAY), '09:00:00'),
   'Integração de Sensores', 'marina.costa@altave.demo',
   'Detecção perimetral na UPGN de Caraguatatuba', NULL),
  ('Instalar sensores na cerca perimetral — Caraguatatuba',
   'Instalar os sensores e câmeras ao longo da cerca e testar a cobertura de cada trecho.',
   NULL,
   'bloqueado', 'alta', DATE_ADD(CURDATE(), INTERVAL -5 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -55 DAY), '09:00:00'),
   'Instalação Onshore', 'marina.costa@altave.demo',
   'Detecção perimetral na UPGN de Caraguatatuba', NULL),
  ('Cadastrar zonas e níveis de alerta — Caraguatatuba',
   'Cadastrar as zonas de cada trecho da cerca e os níveis de alerta aprovados pela unidade.',
   NULL,
   'teste', 'media', DATE_ADD(CURDATE(), INTERVAL 10 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -40 DAY), '09:00:00'),
   'Núcleo de Vídeo Analytics', 'marina.costa@altave.demo',
   'Detecção perimetral na UPGN de Caraguatatuba', NULL),
  ('Integrar alarmes ao sistema da unidade — Caraguatatuba',
   'Enviar os alarmes de intrusão para o sistema de segurança da unidade.',
   NULL,
   'aberta', 'media', DATE_ADD(CURDATE(), INTERVAL 22 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -10 DAY), '09:00:00'),
   'Núcleo de Integração OT', 'marina.costa@altave.demo',
   'Detecção perimetral na UPGN de Caraguatatuba', NULL),
  ('Montar câmeras para o convés — Maricá',
   'Montar as câmeras com proteção para ambiente marinho e executar os testes de bancada.',
   NULL,
   'review', 'alta', DATE_ADD(CURDATE(), INTERVAL -45 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -75 DAY), '09:00:00'),
   'Integração de Sensores', 'ricardo.tavares@altave.demo',
   'Vigilância do convés no FPSO Cidade de Maricá', NULL),
  ('Instalar câmeras no convés — Maricá',
   'Instalar as câmeras no convés e nos acessos externos durante o embarque programado.',
   NULL,
   'em andamento', 'critica', DATE_ADD(CURDATE(), INTERVAL -3 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -40 DAY), '09:00:00'),
   'Instalação Offshore', 'ricardo.tavares@altave.demo',
   'Vigilância do convés no FPSO Cidade de Maricá', NULL),
  ('Configurar regras de EPI e permanência — Maricá',
   'Configurar as regras de uso de EPI e permanência em áreas de risco e ajustar com a operação.',
   NULL,
   'em andamento', 'alta', DATE_ADD(CURDATE(), INTERVAL 20 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -35 DAY), '09:00:00'),
   'Núcleo de Vídeo Analytics', 'ricardo.tavares@altave.demo',
   'Vigilância do convés no FPSO Cidade de Maricá', NULL),
  ('Integrar alarmes ao supervisório — Maricá',
   'Enviar os alarmes de convés para o supervisório da sala de controle.',
   NULL,
   'aberta', 'media', DATE_ADD(CURDATE(), INTERVAL 30 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -12 DAY), '09:00:00'),
   'Núcleo de Integração OT', 'ricardo.tavares@altave.demo',
   'Vigilância do convés no FPSO Cidade de Maricá', NULL),
  ('Configurar plataforma multiunidade — Macaé',
   'Cadastrar as unidades, câmeras e perfis de acesso na plataforma da central.',
   NULL,
   'em andamento', 'media', DATE_ADD(CURDATE(), INTERVAL 15 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -55 DAY), '09:00:00'),
   'Time Software', 'helena.prado@altave.demo',
   'Central de monitoramento integrada da Base de Macaé', NULL),
  ('Montar painéis e mapas da central — Macaé',
   'Montar os painéis com mapas, câmeras e alarmes de cada unidade.',
   NULL,
   'teste', 'baixa', DATE_ADD(CURDATE(), INTERVAL 25 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -30 DAY), '09:00:00'),
   'Núcleo de Vídeo Analytics', 'helena.prado@altave.demo',
   'Central de monitoramento integrada da Base de Macaé', NULL),
  ('Instalar videowall da central — Macaé',
   'Instalar o videowall e as estações de operação da central.',
   NULL,
   'aberta', 'baixa', DATE_ADD(CURDATE(), INTERVAL 35 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -8 DAY), '09:00:00'),
   'Time Implantação', 'helena.prado@altave.demo',
   'Central de monitoramento integrada da Base de Macaé', NULL),
  ('Fazer levantamento técnico a bordo — NS-42',
   'Visitar a sonda, levantar pontos de instalação, rotas de cabo e alimentação disponível.',
   NULL,
   'aberta', 'media', DATE_ADD(CURDATE(), INTERVAL 20 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -15 DAY), '09:00:00'),
   'Instalação Offshore', 'marina.costa@altave.demo',
   'Monitoramento da sonda NS-42 na Bacia de Santos', NULL),
  ('Fazer vistoria técnica do pátio — Porto do Açu',
   'Vistoriar o pátio, definir o ponto da torre e verificar alimentação e rota do enlace.',
   'Instalação concluída em campo, com alinhamento das câmeras, testes de enlace e alimentação. Termo de aceite assinado pelo responsável do cliente.',
   'concluida', 'media', DATE_ADD(CURDATE(), INTERVAL -125 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -145 DAY), '09:00:00'),
   'Instalação Onshore', 'ricardo.tavares@altave.demo',
   'Torre de observação no Porto do Açu', NULL),
  ('Fabricar torre de 30 m — Porto do Açu',
   'Fabricar a torre de 30 m e preparar a base de fixação.',
   NULL,
   'aberta', 'media', DATE_ADD(CURDATE(), INTERVAL -60 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -120 DAY), '09:00:00'),
   'Montagem de Aeróstatos e Torres', 'ricardo.tavares@altave.demo',
   'Torre de observação no Porto do Açu', NULL),
  ('Diagnosticar e substituir câmera térmica da torre 2 — Cabiúnas',
   'Diagnosticar a falha em campo e substituir a câmera térmica danificada.',
   'Instalação concluída em campo, com alinhamento das câmeras, testes de enlace e alimentação. Termo de aceite assinado pelo responsável do cliente.',
   'concluida', 'alta', DATE_ADD(CURDATE(), INTERVAL -92 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -98 DAY), '09:00:00'),
   'Instalação Onshore', 'gustavo.pires@altave.demo',
   NULL, 'Câmera térmica da torre 2 sem imagem — Cabiúnas'),
  ('Executar revisão preventiva das torres — Cabiúnas',
   'Limpar lentes, revisar fixações, aterramento e caixas de proteção das 3 torres.',
   'Instalação concluída em campo, com alinhamento das câmeras, testes de enlace e alimentação. Termo de aceite assinado pelo responsável do cliente.',
   'concluida', 'baixa', DATE_ADD(CURDATE(), INTERVAL -22 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -38 DAY), '09:00:00'),
   'Instalação Onshore', 'larissa.monteiro@altave.demo',
   NULL, 'Revisão semestral das torres — Cabiúnas'),
  ('Atualizar firmware das câmeras — Cabiúnas',
   'Atualizar o firmware das câmeras e validar o retorno das imagens na plataforma.',
   'Configuração aplicada e validada com a operação do cliente. Regras de detecção, perfis de acesso e integrações testados; parâmetros documentados.',
   'concluida', 'baixa', DATE_ADD(CURDATE(), INTERVAL -25 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -38 DAY), '09:00:00'),
   'Time Software', 'larissa.monteiro@altave.demo',
   NULL, 'Revisão semestral das torres — Cabiúnas'),
  ('Ajustar zonas e sensibilidade do acesso norte — Cabiúnas',
   'Revisar as zonas de detecção e a sensibilidade das regras do acesso norte.',
   NULL,
   'teste', 'media', DATE_ADD(CURDATE(), INTERVAL 5 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -10 DAY), '09:00:00'),
   'Núcleo de Vídeo Analytics', 'gustavo.pires@altave.demo',
   NULL, 'Falsos alarmes de intrusão no acesso norte — Cabiúnas'),
  ('Podar vegetação e reposicionar câmera — Cabiúnas',
   'Acompanhar a poda da vegetação e reposicionar a câmera 5 para reduzir interferências.',
   'Instalação concluída em campo, com alinhamento das câmeras, testes de enlace e alimentação. Termo de aceite assinado pelo responsável do cliente.',
   'concluida', 'baixa', DATE_ADD(CURDATE(), INTERVAL -4 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -10 DAY), '09:00:00'),
   'Instalação Onshore', 'gustavo.pires@altave.demo',
   NULL, 'Falsos alarmes de intrusão no acesso norte — Cabiúnas'),
  ('Substituir rádio do enlace de vídeo — Itaguaí',
   'Embarcar, substituir o rádio do enlace e testar o vídeo com o aeróstato lançado.',
   'Instalação concluída em campo, com alinhamento das câmeras, testes de enlace e alimentação. Termo de aceite assinado pelo responsável do cliente.',
   'concluida', 'critica', DATE_ADD(CURDATE(), INTERVAL -62 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -69 DAY), '09:00:00'),
   'Instalação Offshore', 'larissa.monteiro@altave.demo',
   NULL, 'Perda de enlace de vídeo do aeróstato — Itaguaí'),
  ('Ajustar buffer de vídeo na plataforma — Itaguaí',
   'Ajustar o buffer e a reconexão automática do stream para tolerar quedas curtas.',
   'Configuração aplicada e validada com a operação do cliente. Regras de detecção, perfis de acesso e integrações testados; parâmetros documentados.',
   'concluida', 'alta', DATE_ADD(CURDATE(), INTERVAL -63 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -68 DAY), '09:00:00'),
   'Núcleo de Integração OT', 'larissa.monteiro@altave.demo',
   NULL, 'Perda de enlace de vídeo do aeróstato — Itaguaí'),
  ('Inspecionar envelope e cabo de amarração — Itaguaí',
   'Inspecionar o envelope, as costuras e o cabo de amarração e registrar as evidências.',
   NULL,
   'em andamento', 'media', DATE_ADD(CURDATE(), INTERVAL 10 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -5 DAY), '09:00:00'),
   'Montagem de Aeróstatos e Torres', 'gustavo.pires@altave.demo',
   NULL, 'Inspeção do envelope do aeróstato — Itaguaí'),
  ('Corrigir fila de eventos térmicos — P-74',
   'Analisar a fila de eventos, corrigir o envio ao supervisório e medir o tempo de entrega.',
   'Configuração aplicada e validada com a operação do cliente. Regras de detecção, perfis de acesso e integrações testados; parâmetros documentados.',
   'concluida', 'alta', DATE_ADD(CURDATE(), INTERVAL -47 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -53 DAY), '09:00:00'),
   'Núcleo de Integração OT', 'larissa.monteiro@altave.demo',
   NULL, 'Alarmes de temperatura atrasados — P-74'),
  ('Configurar zonas térmicas do módulo de compressão — P-74',
   'Configurar as novas zonas e limiares térmicos do módulo de compressão.',
   NULL,
   'review', 'media', DATE_ADD(CURDATE(), INTERVAL 2 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -22 DAY), '09:00:00'),
   'Núcleo de Vídeo Analytics', 'gustavo.pires@altave.demo',
   NULL, 'Novas zonas térmicas para o módulo de compressão — P-74'),
  ('Instalar câmera térmica adicional — P-74',
   'Instalar uma câmera térmica adicional voltada para o módulo de compressão.',
   NULL,
   'bloqueado', 'media', DATE_ADD(CURDATE(), INTERVAL -2 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -20 DAY), '09:00:00'),
   'Instalação Offshore', 'gustavo.pires@altave.demo',
   NULL, 'Novas zonas térmicas para o módulo de compressão — P-74'),
  ('Limpar e aplicar proteção nas lentes do convés — P-74',
   'Limpar as lentes e aplicar película de proteção contra maresia.',
   NULL,
   'aberta', 'baixa', DATE_ADD(CURDATE(), INTERVAL 18 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -2 DAY), '09:00:00'),
   'Time Implantação', 'larissa.monteiro@altave.demo',
   NULL, 'Lentes com maresia nas câmeras do convés — P-74'),
  ('Realinhar câmera do píer 1 — Santos',
   'Realinhar a câmera, reforçar a fixação e conferir o enquadramento com a central.',
   NULL,
   'verificacao', 'media', DATE_ADD(CURDATE(), INTERVAL 2 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -3 DAY), '09:00:00'),
   'Instalação Onshore', 'gustavo.pires@altave.demo',
   NULL, 'Câmera do píer 1 desalinhada após ventania — Santos'),
  ('Ajustar retenção e liberar espaço de gravação — São Sebastião',
   'Ajustar a política de retenção, liberar espaço e configurar alerta de disco.',
   'Configuração aplicada e validada com a operação do cliente. Regras de detecção, perfis de acesso e integrações testados; parâmetros documentados.',
   'concluida', 'alta', DATE_ADD(CURDATE(), INTERVAL -27 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -30 DAY), '09:00:00'),
   'Time Software', 'larissa.monteiro@altave.demo',
   NULL, 'Servidor de gravação sem espaço — Terminal de São Sebastião'),
  ('Levantar protocolo do novo supervisório — Cabiúnas',
   'Levantar o protocolo e os pontos de integração do novo supervisório.',
   NULL,
   'aberta', 'baixa', DATE_ADD(CURDATE(), INTERVAL -10 DAY), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -34 DAY), '09:00:00'),
   'Núcleo de Integração OT', 'gustavo.pires@altave.demo',
   NULL, 'Integração com novo supervisório — Cabiúnas');

INSERT INTO os
  (os_titulo, os_descricao, os_resumo, os_status, prioridade, data_limite, data_criacao,
   id_criador, id_time_responsavel, projeto_id, manutencao_id)
SELECT s.titulo, s.descricao, s.resumo, s.os_status, s.prioridade, s.data_limite, s.data_criacao,
       c.id_usuario, t.id_time, p.projeto_id, m.manutencao_id
  FROM tmp_seed_os s
  JOIN usuarios c ON c.email = s.criador_email
  JOIN time t ON t.nome_time = s.time_nome
  LEFT JOIN projetos p ON p.nome = s.projeto_nome
  LEFT JOIN manutencoes m ON m.resumo = s.manutencao_resumo;

-- -----------------------------------------------------
-- 9. Verificações do monitoramento
--    concluída / review aprovada => aprovada, bloqueada => reprovada com justificativa
-- -----------------------------------------------------
INSERT INTO os_verificacoes (os_id, resultado, justificativa, usuario_id, data_criacao) VALUES
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar e testar kit de câmeras — Cabiúnas'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'beatriz.carvalho@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -212 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar estrutura e câmeras em campo — Cabiúnas'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'andre.santos@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -187 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Configurar plataforma e regras de detecção — Cabiúnas'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'monitoramento@empresa.com'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -177 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Integrar eventos ao sistema de alarmes do terminal — Cabiúnas'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'beatriz.carvalho@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -167 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar aeróstato e estação de solo — Itaguaí'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'andre.santos@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -177 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar estação de solo a bordo — Itaguaí'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'monitoramento@empresa.com'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -152 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Configurar vídeo e alarmes da embarcação — Itaguaí'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'beatriz.carvalho@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -132 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Integrar eventos ao centro de controle — Itaguaí'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'andre.santos@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -122 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar e testar kit de câmeras — P-74'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'monitoramento@empresa.com'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -152 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar estrutura e câmeras em campo — P-74'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'beatriz.carvalho@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -127 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Configurar plataforma e regras de detecção — P-74'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'andre.santos@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -117 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Integrar alarmes térmicos ao supervisório — P-74'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'monitoramento@empresa.com'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -107 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar torres de câmeras — Santos'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'beatriz.carvalho@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -82 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar torres nos píeres 1 e 2 — Santos'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'andre.santos@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -11 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Preparar sensores e câmeras do perímetro — Caraguatatuba'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'monitoramento@empresa.com'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -62 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar sensores na cerca perimetral — Caraguatatuba'), 'reprovada', 'Na validação, 3 das 8 câmeras não enviaram eventos para a plataforma. Revisar a configuração de rede antes de reenviar.',
   (SELECT id_usuario FROM usuarios WHERE email = 'beatriz.carvalho@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -6 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Fazer vistoria técnica do pátio — Porto do Açu'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'monitoramento@empresa.com'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -127 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Diagnosticar e substituir câmera térmica da torre 2 — Cabiúnas'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'andre.santos@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -94 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Executar revisão preventiva das torres — Cabiúnas'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'monitoramento@empresa.com'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -24 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Atualizar firmware das câmeras — Cabiúnas'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'beatriz.carvalho@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -27 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Podar vegetação e reposicionar câmera — Cabiúnas'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'monitoramento@empresa.com'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -6 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Substituir rádio do enlace de vídeo — Itaguaí'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'beatriz.carvalho@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -64 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Ajustar buffer de vídeo na plataforma — Itaguaí'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'andre.santos@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -65 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Corrigir fila de eventos térmicos — P-74'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'beatriz.carvalho@altave.demo'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -49 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar câmera térmica adicional — P-74'), 'reprovada', 'O alarme de intrusão disparou com atraso de cerca de 40 s em relação ao vídeo. Ajustar a sincronização de horário (NTP).',
   (SELECT id_usuario FROM usuarios WHERE email = 'monitoramento@empresa.com'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -3 DAY), '15:00:00')),
  ((SELECT os_id FROM os WHERE os_titulo = 'Ajustar retenção e liberar espaço de gravação — São Sebastião'), 'aprovada', NULL,
   (SELECT id_usuario FROM usuarios WHERE email = 'monitoramento@empresa.com'), TIMESTAMP(DATE_ADD(CURDATE(), INTERVAL -29 DAY), '15:00:00'));

-- -----------------------------------------------------
-- 10. Equipamentos e materiais das O.S.
-- -----------------------------------------------------
INSERT IGNORE INTO equipamentos (nome_equipamento) VALUES
  ('aeróstato'),
  ('cabo de rede'),
  ('conector rj45'),
  ('câmera térmica'),
  ('câmera óptica'),
  ('patch cord'),
  ('roteador'),
  ('sensor de movimento'),
  ('switch'),
  ('torre');

INSERT INTO item_equipamento_os (os_id, equipamento_id, quantidade) VALUES
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar e testar kit de câmeras — Cabiúnas'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'câmera óptica'), 4),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar e testar kit de câmeras — Cabiúnas'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'câmera térmica'), 2),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar e testar kit de câmeras — Cabiúnas'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'switch'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar e testar kit de câmeras — Cabiúnas'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'patch cord'), 6),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar estrutura e câmeras em campo — Cabiúnas'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'torre'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar estrutura e câmeras em campo — Cabiúnas'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'cabo de rede'), 12),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar estrutura e câmeras em campo — Cabiúnas'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'conector rj45'), 24),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar estrutura e câmeras em campo — Cabiúnas'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'roteador'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar aeróstato e estação de solo — Itaguaí'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'aeróstato'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar aeróstato e estação de solo — Itaguaí'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'câmera óptica'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar aeróstato e estação de solo — Itaguaí'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'câmera térmica'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar estação de solo a bordo — Itaguaí'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'roteador'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar estação de solo a bordo — Itaguaí'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'switch'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar estação de solo a bordo — Itaguaí'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'cabo de rede'), 20),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar e testar kit de câmeras — P-74'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'câmera óptica'), 4),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar e testar kit de câmeras — P-74'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'câmera térmica'), 2),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar e testar kit de câmeras — P-74'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'switch'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar e testar kit de câmeras — P-74'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'patch cord'), 6),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar estrutura e câmeras em campo — P-74'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'torre'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar estrutura e câmeras em campo — P-74'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'cabo de rede'), 12),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar estrutura e câmeras em campo — P-74'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'conector rj45'), 24),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar estrutura e câmeras em campo — P-74'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'roteador'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar torres de câmeras — Santos'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'torre'), 4),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar torres de câmeras — Santos'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'câmera óptica'), 8),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar torres de câmeras — Santos'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'câmera térmica'), 4),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar torres nos píeres 1 e 2 — Santos'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'cabo de rede'), 16),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar torres nos píeres 1 e 2 — Santos'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'conector rj45'), 32),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar torres nos píeres 1 e 2 — Santos'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'roteador'), 2),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar torres nos píeres 3 e 4 — Santos'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'cabo de rede'), 16),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar torres nos píeres 3 e 4 — Santos'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'conector rj45'), 32),
  ((SELECT os_id FROM os WHERE os_titulo = 'Preparar sensores e câmeras do perímetro — Caraguatatuba'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'sensor de movimento'), 12),
  ((SELECT os_id FROM os WHERE os_titulo = 'Preparar sensores e câmeras do perímetro — Caraguatatuba'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'câmera óptica'), 6),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar sensores na cerca perimetral — Caraguatatuba'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'cabo de rede'), 30),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar sensores na cerca perimetral — Caraguatatuba'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'conector rj45'), 40),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar sensores na cerca perimetral — Caraguatatuba'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'switch'), 2),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar câmeras para o convés — Maricá'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'câmera óptica'), 10),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar câmeras para o convés — Maricá'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'câmera térmica'), 2),
  ((SELECT os_id FROM os WHERE os_titulo = 'Montar câmeras para o convés — Maricá'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'switch'), 2),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar câmeras no convés — Maricá'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'cabo de rede'), 25),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar câmeras no convés — Maricá'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'conector rj45'), 50),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar câmeras no convés — Maricá'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'patch cord'), 10),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar videowall da central — Macaé'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'switch'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar videowall da central — Macaé'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'cabo de rede'), 10),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar videowall da central — Macaé'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'patch cord'), 8),
  ((SELECT os_id FROM os WHERE os_titulo = 'Fabricar torre de 30 m — Porto do Açu'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'torre'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Diagnosticar e substituir câmera térmica da torre 2 — Cabiúnas'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'câmera térmica'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Executar revisão preventiva das torres — Cabiúnas'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'conector rj45'), 10),
  ((SELECT os_id FROM os WHERE os_titulo = 'Substituir rádio do enlace de vídeo — Itaguaí'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'roteador'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar câmera térmica adicional — P-74'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'câmera térmica'), 1),
  ((SELECT os_id FROM os WHERE os_titulo = 'Instalar câmera térmica adicional — P-74'),
   (SELECT equipamento_id FROM equipamentos WHERE nome_equipamento = 'cabo de rede'), 8);

COMMIT;

DROP TEMPORARY TABLE IF EXISTS tmp_seed_projetos;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_manutencoes;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_times;
DROP TEMPORARY TABLE IF EXISTS tmp_seed_os;

SELECT 'Seed aplicado: 21 usuários, 6 times novos, 10 projetos, 13 manutenções e 46 O.S.' AS resultado;
