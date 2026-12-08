import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageHeader from '@layout/PageHeader';
import IncidentReportForm from '@widgets/MatchDetailContainer/IncidentReportForm';
import ApiService from '../network/ApiService';

const api = new ApiService();

function IncidentReport({ id }) {
    const [match, setMatch] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let current = true;
        api.get(`app/match/${id}`).then(result => {
            if (current) setMatch(result);
        }).catch(err => {
            if (current) setError(err.message || 'Das Spiel konnte nicht geladen werden.');
        });
        return () => { current = false; };
    }, [id]);

    if (!match && !error) return <p role="status">Spiel wird geladen …</p>;

    if (error || match.report_submitted || !['completed', 'abbgebrochen'].includes(match.status)) {
        return (
            <div className="card card-padded d-flex flex-column g-16">
                <p role={error ? 'alert' : 'status'}>{error || 'Für dieses Spiel kann derzeit kein Vorfall gemeldet werden.'}</p>
                <Link className="btn" to={`/matches/${id}`}>Zum Spiel</Link>
            </div>
        );
    }

    return <IncidentReportForm match={match} />;
}

export default function IncidentReportPage() {
    const { id } = useParams();
    return (
        <>
            <PageHeader title="Strafsenat-Fall melden" />
            <IncidentReport key={id} id={id} />
        </>
    );
}
