import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Spring from '@components/Spring';
import ApiService from '../../network/ApiService';

const api = new ApiService();

export default function CompleteEndView({ match, onConfirm }) {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const submitted = match.report_submitted || match.status === 'submitted';

    async function submitCleanResult() {
        setError('');
        setSubmitting(true);
        try {
            await api.patch(`app/match/${match.id}/submit`, { text: null });
            await onConfirm();
        } catch (err) {
            setError(err.message || 'Der Spielbericht konnte nicht abgegeben werden.');
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <Spring className="card card-padded d-flex flex-column g-16">
            <h3 style={{ color: 'var(--header)' }}>{submitted ? 'Spielbericht abgegeben' : 'Spielbericht'}</h3>
            {submitted ? (
                match.bericht && <p style={{ whiteSpace: 'pre-wrap' }}>{match.bericht}</p>
            ) : (
                <>
                    {error && <p role="alert">{error}</p>}
                    <div className="d-flex flex-wrap g-16">
                        {!submitting && <Link className="btn" to={`/matches/${match.id}/incident`}>Strafsenat-Fall melden</Link>}
                        {match.status === 'completed' && (
                            <button className="btn" disabled={submitting} onClick={submitCleanResult}>
                                {submitting ? 'Wird abgegeben …' : 'Spiel ohne Vorfall abschließen'}
                            </button>
                        )}
                    </div>
                </>
            )}
        </Spring>
    );
}
