-- V19: Add optimistic locking version columns to mutable CMS and inquiry tables.
-- Existing rows default cleanly to 0; V1-V17 migrations remain untouched.

IF COL_LENGTH(N'dbo.projects', N'version') IS NULL
BEGIN
    ALTER TABLE dbo.projects
        ADD version BIGINT NOT NULL CONSTRAINT DF_projects_version DEFAULT (0);
END;
GO

IF COL_LENGTH(N'dbo.site_profile', N'version') IS NULL
BEGIN
    ALTER TABLE dbo.site_profile
        ADD version BIGINT NOT NULL CONSTRAINT DF_site_profile_version DEFAULT (0);
END;
GO

IF COL_LENGTH(N'dbo.services', N'version') IS NULL
BEGIN
    ALTER TABLE dbo.services
        ADD version BIGINT NOT NULL CONSTRAINT DF_services_version DEFAULT (0);
END;
GO

IF COL_LENGTH(N'dbo.pricing_packages', N'version') IS NULL
BEGIN
    ALTER TABLE dbo.pricing_packages
        ADD version BIGINT NOT NULL CONSTRAINT DF_pricing_packages_version DEFAULT (0);
END;
GO

IF COL_LENGTH(N'dbo.service_policies', N'version') IS NULL
BEGIN
    ALTER TABLE dbo.service_policies
        ADD version BIGINT NOT NULL CONSTRAINT DF_service_policies_version DEFAULT (0);
END;
GO

IF COL_LENGTH(N'dbo.team_members', N'version') IS NULL
BEGIN
    ALTER TABLE dbo.team_members
        ADD version BIGINT NOT NULL CONSTRAINT DF_team_members_version DEFAULT (0);
END;
GO

IF COL_LENGTH(N'dbo.testimonials', N'version') IS NULL
BEGIN
    ALTER TABLE dbo.testimonials
        ADD version BIGINT NOT NULL CONSTRAINT DF_testimonials_version DEFAULT (0);
END;
GO

IF COL_LENGTH(N'dbo.experiences', N'version') IS NULL
BEGIN
    ALTER TABLE dbo.experiences
        ADD version BIGINT NOT NULL CONSTRAINT DF_experiences_version DEFAULT (0);
END;
GO

IF COL_LENGTH(N'dbo.faqs', N'version') IS NULL
BEGIN
    ALTER TABLE dbo.faqs
        ADD version BIGINT NOT NULL CONSTRAINT DF_faqs_version DEFAULT (0);
END;
GO

IF COL_LENGTH(N'dbo.process_steps', N'version') IS NULL
BEGIN
    ALTER TABLE dbo.process_steps
        ADD version BIGINT NOT NULL CONSTRAINT DF_process_steps_version DEFAULT (0);
END;
GO

IF COL_LENGTH(N'dbo.skills', N'version') IS NULL
BEGIN
    ALTER TABLE dbo.skills
        ADD version BIGINT NOT NULL CONSTRAINT DF_skills_version DEFAULT (0);
END;
GO

IF COL_LENGTH(N'dbo.inquiries', N'version') IS NULL
BEGIN
    ALTER TABLE dbo.inquiries
        ADD version BIGINT NOT NULL CONSTRAINT DF_inquiries_version DEFAULT (0);
END;
GO
