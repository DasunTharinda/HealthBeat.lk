-- Read-only inventory. Shows no patient records. Presence does not imply clinical approval.
SELECT report_type, param_code, unit, male_min, male_max, female_min, female_max,
       CASE WHEN male_min IS NULL OR male_max IS NULL THEN 'Missing'
            WHEN male_min < 0 OR male_min >= male_max THEN 'Invalid' ELSE 'Present' END AS male_bounds,
       CASE WHEN female_min IS NULL OR female_max IS NULL THEN 'Missing'
            WHEN female_min < 0 OR female_min >= female_max THEN 'Invalid' ELSE 'Present' END AS female_bounds
FROM healthbeat.lab_parameters
WHERE (report_type='FBC' AND param_code IN ('WBC','RBC','HGB','PLT'))
   OR (report_type='FBS' AND param_code='FBS')
ORDER BY report_type, param_code;
