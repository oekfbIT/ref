import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import Spring from '@components/Spring';
import PlayerRow from '@components/Row/PlayerRow';
import TabButton from '@ui/TabButton';
import CustomSelect from '@ui/CustomSelect';
import ApiService from '../../network/ApiService';
import styles from './IncidentReportForm.module.scss';

const formats = [
    ['audio/webm;codecs=opus', 'webm'],
    ['audio/ogg;codecs=opus', 'ogg'],
    ['audio/mp4', 'mp4'],
];
const incidentOptions = [
    { value: '', label: 'Keine Angabe' },
    { value: 'altercation', label: 'Auseinandersetzung' },
    { value: 'abusiveLanguage', label: 'Beleidigung' },
    { value: 'dangerousPlay', label: 'Gefährliches Spiel' },
    { value: 'other', label: 'Sonstiges' },
];
const maxAudioSize = 6_000_000;
const api = new ApiService();

const maxReportLength = 12000;
const stepTitles = ['Vorfall und Beteiligte', 'Bericht zum Vorfall', 'Bericht bestätigen'];

export default function IncidentReportForm({ match }) {
    const navigate = useNavigate();
    const [step, setStep] = useState(0);
    const [activeTab, setActiveTab] = useState('home');
    const [selected, setSelected] = useState([]);
    const [text, setText] = useState('');
    const [incidentType, setIncidentType] = useState('');
    const [minute, setMinute] = useState('');
    const [recording, setRecording] = useState(null);
    const [transcription, setTranscription] = useState(null);
    const [transcriptionAttempt, setTranscriptionAttempt] = useState(0);
    const [audioUrl, setAudioUrl] = useState('');
    const [audioBusy, setAudioBusy] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const heading = useRef(null);
    const fileInput = useRef(null);
    const insertedTranscript = useRef('');
    const session = useRef(null);
    const mounted = useRef(false);

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            const current = session.current;
            if (current) {
                current.recorder.onstop = null;
                if (current.recorder.state !== 'inactive') current.recorder.stop();
                current.stream.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    useEffect(() => {
        heading.current?.focus();
    }, [step]);

    useEffect(() => {
        if (!recording) {
            setAudioUrl('');
            return undefined;
        }
        const url = URL.createObjectURL(recording.file);
        setAudioUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [recording]);

    useEffect(() => {
        if (!recording) return undefined;

        let current = true;
        const form = new FormData();
        form.append('audio', recording.file, `spielbericht.${recording.extension}`);
        api.post(`app/match/${match.id}/disciplinary-report/transcribe`, form).then(result => {
            if (!current) return;
            const previous = insertedTranscript.current;
            insertedTranscript.current = result.text;
            setText(draft => {
                let notes = draft.trimEnd();
                if (previous && notes === previous) notes = '';
                else if (previous && notes.endsWith(`\n\n${previous}`)) notes = notes.slice(0, -(previous.length + 2));
                return [notes, result.text].filter(Boolean).join('\n\n');
            });
            setTranscription({ recording, id: result.recording_id });
        }).catch(err => {
            if (current) setTranscription({ recording, error: err.message || 'Die Transkription ist fehlgeschlagen.' });
        });
        return () => { current = false; };
    }, [match.id, recording, transcriptionAttempt]);

    const currentTranscript = transcription?.recording === recording ? transcription : null;
    const reportText = text.trim();

    const startRecording = async () => {
        setError('');
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
            setError('Audioaufnahme ist in diesem Browser nicht verfügbar. Bitte einen Bericht schreiben.');
            return;
        }
        const format = formats.find(([type]) => MediaRecorder.isTypeSupported(type));
        if (!format) {
            setError('Dieser Browser unterstützt kein verfügbares Audioformat.');
            return;
        }
        setAudioBusy(true);
        let stream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (!mounted.current) {
                stream.getTracks().forEach(track => track.stop());
                return;
            }
            const [mimeType, extension] = format;
            const recorder = new MediaRecorder(stream, { mimeType });
            const chunks = [];
            let size = 0;
            let failed = false;
            session.current = { recorder, stream };
            recorder.ondataavailable = ({ data }) => {
                if (!data.size) return;
                chunks.push(data);
                size += data.size;
                if (size > maxAudioSize && recorder.state !== 'inactive') recorder.stop();
            };
            recorder.onerror = () => {
                failed = true;
                setError('Die Aufnahme wurde unterbrochen.');
            };
            recorder.onstop = () => {
                stream.getTracks().forEach(track => track.stop());
                session.current = null;
                setAudioBusy(false);
                if (failed) return;
                if (size > maxAudioSize || !size) {
                    setError('Bitte eine kürzere Aufnahme erstellen (maximal 6 MB).');
                    return;
                }
                setRecording({ file: new Blob(chunks, { type: mimeType }), extension });
            };
            recorder.start(1000);
        } catch {
            stream?.getTracks().forEach(track => track.stop());
            session.current = null;
            setAudioBusy(false);
            setError('Mikrofon nicht verfügbar. Bitte die Berechtigung prüfen oder einen Bericht schreiben.');
        }
    };

    const loadAudioFile = event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        const extension = file.name.split('.').pop().toLowerCase();
        if (!['webm', 'ogg', 'mp4', 'm4a'].includes(extension) || !file.size || file.size > maxAudioSize) {
            setError('Bitte eine WebM-, Ogg-, MP4- oder M4A-Aufnahme mit maximal 6 MB auswählen.');
            return;
        }
        setError('');
        setRecording({ file, extension });
    };

    const players = {
        home: match.home_blanket?.players || [],
        away: match.away_blanket?.players || [],
    };
    const minuteValid = minute === '' || (/^\d+$/.test(minute) && Number(minute) <= 150);
    const canReview = !audioBusy && !!reportText && reportText.length <= maxReportLength &&
        (!recording || !!currentTranscript?.id);
    const canAdvance = step === 0 ? selected.length > 0 && minuteValid : canReview;

    function goToStep(next) {
        setError('');
        setStep(next);
    }

    async function submit() {
        if (submitting || !selected.length || !minuteValid || !canReview) return;
        setError('');
        setSubmitting(true);
        try {
            const form = new FormData();
            form.append('playerIds', JSON.stringify(selected));
            form.append('text', reportText);
            if (incidentType) form.append('incidentType', incidentType);
            if (minute !== '') form.append('minute', minute);
            if (currentTranscript?.id) form.append('recordingId', currentTranscript.id);
            await api.post(`app/match/${match.id}/disciplinary-report`, form);
            toast.success('Strafsenat-Fall gemeldet.');
            navigate('/matches', { replace: true });
        } catch (err) {
            setError(err.message || 'Der Spielbericht konnte nicht abgegeben werden.');
            setSubmitting(false);
        }
    }

    return (
        <Spring className={`card card-padded ${styles.wizard}`}>
            <header>
                <p className={styles.progress}>Schritt {step + 1} von {stepTitles.length}</p>
                <h2 ref={heading} tabIndex={-1}>{stepTitles[step]}</h2>
            </header>
            {error && <p role="alert">{error}</p>}

            {step === 0 && (
                <>
                    <div className={styles.details}>
                        <div className="d-flex flex-column g-8">
                            <span id="incident-type-label">Art des Vorfalls</span>
                            <CustomSelect options={incidentOptions}
                                          value={incidentOptions.find(option => option.value === incidentType)}
                                          aria-labelledby="incident-type-label"
                                          onChange={option => setIncidentType(option.value)} />
                        </div>
                        <label className="d-flex flex-column g-8">
                            Ungefähre Spielminute
                            <input type="number" inputMode="numeric" min={0} max={150} className="field" value={minute}
                                   aria-invalid={!minuteValid} onChange={event => setMinute(event.target.value)} />
                            {!minuteValid && <span>Bitte eine ganze Minute von 0 bis 150 eingeben.</span>}
                        </label>
                    </div>
                    <section className="d-flex flex-column g-8" aria-labelledby="incident-roster-label">
                        <p id="incident-roster-label">Beteiligte Spieler · {selected.length} ausgewählt</p>
                        <div className="tab-nav col-2" role="group" aria-label="Spielkader">
                            <TabButton title="HEIM" active={activeTab === 'home'} type="color" color="accent"
                                       onClick={() => setActiveTab('home')} />
                            <TabButton title="AUSWÄRTS" active={activeTab === 'away'} type="color" color="grass"
                                       onClick={() => setActiveTab('away')} />
                        </div>
                        <div className={styles.roster}>
                            {players[activeTab].map((player, index) => (
                                <PlayerRow key={player.id} player={player} index={index}
                                           selected={selected.includes(player.id)}
                                           onClick={() => setSelected(ids => ids.includes(player.id)
                                               ? ids.filter(id => id !== player.id)
                                               : [...ids, player.id])} />
                            ))}
                        </div>
                    </section>
                </>
            )}

            {step === 1 && (
                <>
                    <label className="d-flex flex-column g-8">
                        Spielbericht
                        <textarea rows={5} className={`field ${styles.report}`} value={text} maxLength={maxReportLength}
                                  onChange={event => setText(event.target.value)} />
                    </label>
                    <div className={styles.actions}>
                        {audioBusy ? (
                            <button type="button" className="btn" onClick={() => session.current?.recorder.stop()}>
                                Aufnahme beenden
                            </button>
                        ) : (
                            <button type="button" className="btn" onClick={startRecording}>
                                {recording ? 'Neu aufnehmen' : 'Audio aufnehmen'}
                            </button>
                        )}
                        <button type="button" className="btn" disabled={audioBusy} onClick={() => fileInput.current?.click()}>
                            Audiodatei auswählen
                        </button>
                        <input hidden ref={fileInput} type="file" accept=".webm,.ogg,.mp4,.m4a"
                               onChange={loadAudioFile} />
                    </div>
                    {audioUrl && (
                        <div className={styles.actions}>
                            <audio controls src={audioUrl} aria-label="Aufnahme zum Spielbericht" />
                            <button type="button" className="btn" disabled={audioBusy} onClick={() => setRecording(null)}>
                                Audio entfernen
                            </button>
                        </div>
                    )}
                    {recording && !currentTranscript && <p role="status">Aufnahme wird transkribiert …</p>}
                    {currentTranscript?.id && <p role="status">Transkript zum Spielbericht hinzugefügt.</p>}
                    {currentTranscript?.error && (
                        <div className="d-flex flex-column g-8">
                            <p role="alert">{currentTranscript.error}</p>
                            <button type="button" className="btn" disabled={audioBusy} onClick={() => {
                                setTranscription(null);
                                setTranscriptionAttempt(attempt => attempt + 1);
                            }}>Transkription erneut versuchen</button>
                        </div>
                    )}
                    {reportText.length > maxReportLength && <p role="alert">Der Spielbericht darf maximal 12.000 Zeichen enthalten.</p>}
                </>
            )}

            {step === 2 && (
                <>
                    <div>
                        <strong>{incidentOptions.find(option => option.value === incidentType).label}</strong>
                        {minute !== '' && <span> · {minute}. Minute</span>}
                    </div>
                    <ul className={styles.summary}>
                        {Object.entries(players).flatMap(([side, roster]) => roster.filter(player => selected.includes(player.id))
                            .map(player => <li key={player.id}>{side === 'home' ? 'Heim' : 'Auswärts'} · #{player.number} {player.name}</li>))}
                    </ul>
                    <p className={styles.preview}>{reportText}</p>
                    {audioUrl && <audio controls src={audioUrl} aria-label="Aufnahme zum Spielbericht" />}
                </>
            )}

            <div className={styles.navigation}>
                {step === 0 ? (
                    <Link className="btn" to={`/matches/${match.id}`}>Zum Spiel</Link>
                ) : (
                    <button type="button" className="btn" disabled={submitting || audioBusy} onClick={() => goToStep(step - 1)}>
                        Zurück
                    </button>
                )}
                {step < 2 ? (
                    <button type="button" className="btn" disabled={!canAdvance} onClick={() => goToStep(step + 1)}>Weiter</button>
                ) : (
                    <button type="button" className="btn" disabled={submitting} onClick={submit}>
                        {submitting ? 'Wird gesendet …' : 'Bestätigen und senden'}
                    </button>
                )}
            </div>
        </Spring>
    );
}
