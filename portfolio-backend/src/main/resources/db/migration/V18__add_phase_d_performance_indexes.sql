-- V18: Phase D non-clustered performance indexes for SQL Server query paths
-- Every index targets an observed repository query/sort pattern and uses idempotent sys.indexes guards.

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IX_inquiries_created_at'
      AND object_id = OBJECT_ID(N'dbo.inquiries')
)
BEGIN
    CREATE INDEX IX_inquiries_created_at
        ON dbo.inquiries (created_at DESC);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IX_inquiries_type_status_created'
      AND object_id = OBJECT_ID(N'dbo.inquiries')
)
BEGIN
    CREATE INDEX IX_inquiries_type_status_created
        ON dbo.inquiries (inquiry_type, status, created_at DESC);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IX_projects_created_at'
      AND object_id = OBJECT_ID(N'dbo.projects')
)
BEGIN
    CREATE INDEX IX_projects_created_at
        ON dbo.projects (created_at DESC);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IX_projects_featured_created'
      AND object_id = OBJECT_ID(N'dbo.projects')
)
BEGIN
    CREATE INDEX IX_projects_featured_created
        ON dbo.projects (featured, created_at DESC)
        WHERE status = N'PUBLISHED';
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IX_pricing_packages_published_order'
      AND object_id = OBJECT_ID(N'dbo.pricing_packages')
)
BEGIN
    CREATE INDEX IX_pricing_packages_published_order
        ON dbo.pricing_packages (published, display_order ASC, name ASC);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IX_process_steps_published_step'
      AND object_id = OBJECT_ID(N'dbo.process_steps')
)
BEGIN
    CREATE INDEX IX_process_steps_published_step
        ON dbo.process_steps (published, step_number ASC);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IX_service_policies_published_order'
      AND object_id = OBJECT_ID(N'dbo.service_policies')
)
BEGIN
    CREATE INDEX IX_service_policies_published_order
        ON dbo.service_policies (published, display_order ASC, title ASC);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IX_faqs_published_order'
      AND object_id = OBJECT_ID(N'dbo.faqs')
)
BEGIN
    CREATE INDEX IX_faqs_published_order
        ON dbo.faqs (published, display_order ASC, question ASC);
END;
GO
