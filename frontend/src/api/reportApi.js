const API_BASE = '/api/reports';

export async function uploadMedicalReport(
    file,
    reportType,
    signal
) {
    const formData = new FormData();

    formData.append('report_type', reportType);
    formData.append('report', file);

    const response = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        body: formData,
        signal
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || response.status !== 201) {
        const error = new Error(
            data.message || 'Report upload failed.'
        );

        error.status = response.status;

        throw error;
    }

    return data;
}