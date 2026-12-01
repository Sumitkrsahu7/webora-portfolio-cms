IF COL_LENGTH('dbo.projects', 'client_name') IS NULL
BEGIN
    ALTER TABLE dbo.projects
        ADD client_name NVARCHAR(160) NULL,
            role_summary NVARCHAR(255) NULL,
            problem_statement NVARCHAR(MAX) NULL,
            solution_summary NVARCHAR(MAX) NULL,
            outcome_metrics NVARCHAR(MAX) NULL;
END
GO
