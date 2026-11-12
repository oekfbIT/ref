import React from 'react';
import PropTypes from 'prop-types';
import styles from './styles.module.scss';
import Spring from '@components/Spring';
import Score from '@ui/Score';

// Helper functions to format the date and time separately
const formatDate = (dateString) => {
    if (!dateString) return 'Invalid Date';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
        return 'Invalid Date';
    }
    // Use UTC methods to avoid time zone conversion
    const day = ('0' + date.getUTCDate()).slice(-2);
    const month = ('0' + (date.getUTCMonth() + 1)).slice(-2);
    const year = date.getUTCFullYear();

    return `${day}.${month}.${year}`;
};

const formatTime = (dateString) => {
    if (!dateString) return 'Invalid Time';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
        return 'Invalid Time';
    }
    // Use UTC methods to avoid time zone conversion
    const hours = ('0' + date.getUTCHours()).slice(-2);
    const minutes = ('0' + date.getUTCMinutes()).slice(-2);

    return `${hours}:${minutes}`;
};

const RefereeMatchCard = ({ match, index, variant = 'basic' }) => {
    const homeTeam = match?.home_blanket || {};
    const awayTeam = match?.away_blanket || {};

    // Match status logic
    const matchStatus = (matchData) => {
        if (!matchData) return 'Status Unbekannt';
        const { status } = matchData;

        switch (status) {
            case 'pending':
                return "Spielvorschau";
            case 'first':
                return "1. Halbzeit";
            case 'halftime':
                return "Halbzeit";
            case 'second':
                return "2. Halbzeit";
            case 'completed':
                return "Spielbericht Offen";
            case 'submitted':
                return "Spiel Eingereicht";
            case 'done':
                return "Spiel Abgeschlossen und Verrechnet";
            case 'cancelled':
                return "Spiel Abgesagt";
            case 'abbgebrochen':
                return "Spiel Abgebrochen";
            default:
                return "Status Unbekannt";
        }
    };

    return (
        <Spring className={`${styles.container}`} type="slideUp" index={index}>
            <div
                className={"card-padded d-flex flex-column g-20"}
                style={{ paddingBottom: variant !== 'extended' ? 'var(--card-padding)' : 10, cursor: 'pointer' }}
                onClick={() => (window.location.href = `/matches/${match.id}`)}
            >
                <div className={styles.teams}>
                    <div className={styles.team}>
                        {homeTeam.logo && <img className={styles.logo} src={homeTeam.logo} alt="" />}
                        <h5>{homeTeam.name || 'Home Team'}</h5>
                    </div>
                    <Score team1={match?.score?.home || 0} team2={match?.score?.away || 0} variant="alt" />
                    <div className={styles.team}>
                        {awayTeam.logo && <img className={styles.logo} src={awayTeam.logo} alt="" />}
                        <h5>{awayTeam.name || 'Away Team'}</h5>
                    </div>
                </div>
                <div className={styles.status}>{matchStatus(match)}</div>
                <div className={styles.details}>
                    <div>{homeTeam.dress && <img className={styles.dress} src={homeTeam.dress} alt={`Trikot ${homeTeam.name || 'Heim'}`} />}</div>
                    <div className={styles.venue}>
                        <span>Spielplatz:</span>
                        <strong>{match?.details?.location || 'Nicht Zugeordnet'}</strong>
                        <div>{formatDate(match?.details?.date)}</div>
                        <div>{formatTime(match?.details?.date)}</div>
                    </div>
                    <div>{awayTeam.dress && <img className={styles.dress} src={awayTeam.dress} alt={`Trikot ${awayTeam.name || 'Auswärts'}`} />}</div>
                </div>
            </div>

            {variant === 'extended' && (
                <div className="border-top">
                    {/* Add additional extended view details if required */}
                </div>
            )}
        </Spring>
    );
};

RefereeMatchCard.propTypes = {
    match: PropTypes.object.isRequired,
    index: PropTypes.number,
    variant: PropTypes.oneOf(['basic', 'extended']),
};

export default RefereeMatchCard;
