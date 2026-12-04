-- V21: Update included support window copy from 6 months to 45 days post-deploy
UPDATE dbo.services
SET
    deliverables_json    = REPLACE(deliverables_json, N'6 months basic support', N'45 days post-deploy support'),
    starting_price_label = REPLACE(starting_price_label, N'6 Mo Basic', N'45-Day Post-Deploy')
WHERE deliverables_json LIKE N'%6 months basic support%'
   OR starting_price_label LIKE N'%6 Mo Basic%';

UPDATE dbo.process_steps
SET
    description      = REPLACE(description, N'Six months of included basic support', N'45 days of included post-deploy support'),
    deliverable_hint = REPLACE(deliverable_hint, N'6-Month Basic Support Window', N'45-Day Post-Deploy Support Window')
WHERE description LIKE N'%Six months%'
   OR deliverable_hint LIKE N'%6-Month%';

UPDATE dbo.pricing_packages
SET support_period_label = N'45 Days Post-Deploy Support Included'
WHERE support_period_label LIKE N'%6 Month%';

UPDATE dbo.service_policies
SET
    title              = REPLACE(title, N'6 Months Basic Support', N'45 Days Post-Deploy Support'),
    summary            = REPLACE(summary, N'6-month basic support', N'45-day post-deploy support'),
    bullet_points_json = REPLACE(bullet_points_json, N'beyond 6 months', N'beyond 45 days')
WHERE title LIKE N'%6 Month%'
   OR summary LIKE N'%6-month%'
   OR bullet_points_json LIKE N'%6 months%';

UPDATE dbo.faqs
SET
    question = REPLACE(question, N'6-month basic support', N'45-day post-deploy support'),
    answer   = REPLACE(answer, N'6 months of basic post-launch support', N'45 days of post-deploy support')
WHERE question LIKE N'%6-month%'
   OR answer LIKE N'%6 months%';
