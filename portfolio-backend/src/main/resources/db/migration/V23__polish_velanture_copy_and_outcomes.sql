-- Polish site_profile brand copy and replace generic developer boilerplate in services
UPDATE dbo.site_profile
SET bio = N'VELANTURE is a collaborative digital solutions studio helping businesses build trust online with fast websites, online stores, and custom web applications.',
    updated_at = SYSUTCDATETIME()
WHERE bio IS NOT NULL
  AND (
    LOWER(bio) LIKE '%webora%'
    OR LOWER(bio) LIKE '%freelancing platform%'
  );

UPDATE dbo.site_profile
SET company_story = N'VELANTURE partners with startups, growing service businesses, and organizations to plan, design, build, and maintain websites, e-commerce storefronts, and custom web applications.',
    updated_at = SYSUTCDATETIME()
WHERE company_story IS NOT NULL
  AND (
    LOWER(company_story) LIKE '%webora%'
    OR LOWER(company_story) LIKE '%freelancing platform%'
  );

UPDATE dbo.services
SET short_description = N'Get found on Google, build instant trust, and turn visitors into real client enquiries.',
    updated_at = SYSUTCDATETIME()
WHERE LOWER(COALESCE(short_description, '')) LIKE '%using modern web technologies%';

UPDATE dbo.services
SET short_description = N'Complete customer-facing website and secure admin dashboard tailored to your daily operations.',
    updated_at = SYSUTCDATETIME()
WHERE LOWER(COALESCE(short_description, '')) LIKE '%modern frontend and backend technologies%';
