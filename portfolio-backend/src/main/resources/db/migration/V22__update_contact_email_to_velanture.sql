-- V22: Update contact & support email in site_profile to velanture@gmail.com
UPDATE dbo.site_profile
SET
    email = CASE
        WHEN LOWER(LTRIM(RTRIM(email))) LIKE N'%itzurwebora%' THEN N'velanture@gmail.com'
        ELSE email
    END,
    support_email = CASE
        WHEN LOWER(LTRIM(RTRIM(support_email))) LIKE N'%itzurwebora%' THEN N'velanture@gmail.com'
        ELSE support_email
    END
WHERE LOWER(ISNULL(email, N'')) LIKE N'%itzurwebora%'
   OR LOWER(ISNULL(support_email, N'')) LIKE N'%itzurwebora%';
