-- Guarda detalhes das alterações de equipamentos junto ao evento de atualização da O.S.
SET @ddl = IF(
    (SELECT COUNT(*) FROM information_schema.columns
      WHERE table_schema = DATABASE()
        AND table_name = 'historico_os'
        AND column_name = 'detalhes') = 0,
    'ALTER TABLE historico_os ADD COLUMN detalhes TEXT NULL',
    'SELECT 1'
);
PREPARE migration_stmt FROM @ddl;
EXECUTE migration_stmt;
DEALLOCATE PREPARE migration_stmt;
