USE healthbeat;
SET @id=9;
SELECT report_id,report_type,verification_status,verified_at FROM lab_reports WHERE report_id=@id;
SELECT p.param_code,v.ocr_value_text,v.ocr_raw_unit,v.verified_value_text,v.verified_unit,
 v.ocr_page,v.ocr_line,v.status_level
FROM report_values v JOIN lab_parameters p ON p.param_id=v.param_id
WHERE v.report_id=@id ORDER BY v.ocr_page,v.ocr_line;
