import { words } from '../review/history.mjs';
import React, {
    useState,
    useRef,
    useEffect
} from 'react';

import { uploadMedicalReport } from '../api/reportApi.js';
import { reportMessages } from '../reportMessages.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export default function UploadReport({
    lang,
    onBack,
    onUploaded,
    onLogin,
    logoutBusy
}) {
    const t = reportMessages[lang] || reportMessages.en;

    const [reportType, setReportType] = useState('');
    const [file, setFile] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const requestRef = useRef(null);
    const fileInputRef = useRef(null);

    useEffect(() => {
        return () => {
            requestRef.current?.abort();
        };
    }, []);

    function handleFile(event) {
        setFile(event.target.files?.[0] || null);
        setError('');
        setSuccess(false);
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (busy || logoutBusy || requestRef.current) return;

        setError('');
        setSuccess(false);

        if (!['FBC', 'FBS'].includes(reportType)) {
            setError('missingType');
            return;
        }

        if (!file) {
            setError('missingFile');
            return;
        }

        if (file.size === 0) {
            setError('emptyFile');
            return;
        }

        if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) {
            setError('invalidFile');
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            setError('largeFile');
            return;
        }

        const controller = new AbortController();

        requestRef.current = controller;

        setBusy(true);

        try {
            const result = await uploadMedicalReport(
                file,
                reportType,
                controller.signal
            );

            if (controller.signal.aborted) return;

            if (onUploaded && result?.report?.report_id) {
                onUploaded(result.report);
                return;
            }
            setSuccess(true);
            setFile(null);
            setReportType('');

            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }

        } catch (err) {
            if (controller.signal.aborted) return;

            switch (err.status) {
                case 401:
                    onLogin();
                    return;

                case 403:
                    setError('forbidden');
                    break;

                case 413:
                    setError('largeFile');
                    break;

                case 415:
                    setError('invalidFile');
                    break;

                case 429:
                    setError('rateLimit');
                    break;

                default:
                    setError('failed');
            }

        } finally {
            if (requestRef.current === controller) {
                requestRef.current = null;
            }

            if (!controller.signal.aborted) {
                setBusy(false);
            }
        }
    }

    return (
        <section className="report-upload-page">

            <button
                type="button"
                className="secondary"
                onClick={onBack}
                disabled={busy || logoutBusy}
            >
                ← {t.back}
            </button>

            <div className="report-upload-heading">
                <h1>{t.title}</h1>
                <p>{t.subtitle}</p>
            </div>

            <form
                className="report-upload-card"
                onSubmit={handleSubmit}
            >

                <div className="report-test-notice">
                    {t.testOnly}
                </div>

                <div className="report-field">

                    <label htmlFor="report-type">
                        {t.type}
                    </label>

                    <select
                        id="report-type"
                        value={reportType}
                        disabled={busy || logoutBusy}
                        onChange={event => {
                            setReportType(event.target.value);
                            setError('');
                            setSuccess(false);
                        }}
                        required
                    >
                        <option value="">
                            {t.selectType}
                        </option>

                        <option value="FBC">
                            {t.fbc}
                        </option>

                        <option value="FBS">
                            {t.fbs}
                        </option>

                    </select>

                </div>

                <div className="report-file-area">

                    <label htmlFor="report-file">
                        {t.file}
                    </label>

                    <input
                        id="report-file"
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={handleFile}
                        disabled={busy || logoutBusy}
                        required
                    />

                    <p>{t.formats}</p>

                    {file && (
                        <p className="report-selected-file">
                            {file.name}
                        </p>
                    )}

                </div>

                {error && (
                    <div
                        className="report-upload-error"
                        role="alert"
                    >
                        {t[error]}
                    </div>
                )}

                {success && (
                    <div
                        className="report-upload-success"
                        role="status"
                    >
                        {t.success}
                    </div>
                )}

                <button
                    type="submit"
                    className="primary report-submit"
                    disabled={busy || logoutBusy}
                >
                    {busy ? t.uploading : t.upload}
                </button>

                <p className="report-pending-note">
                    {onUploaded ? words(lang).after : t.pending}
                </p>

            </form>

        </section>
    );
}