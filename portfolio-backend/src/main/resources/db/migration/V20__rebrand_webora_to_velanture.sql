-- V20: Rebrand seeded FAQ copy from WEBORA to VELANTURE
UPDATE faqs
SET
    question = REPLACE(question, N'WEBORA', N'VELANTURE'),
    answer   = REPLACE(answer, N'WEBORA', N'VELANTURE')
WHERE question LIKE N'%WEBORA%' OR answer LIKE N'%WEBORA%';
