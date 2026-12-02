import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { ChevronLeft } from 'lucide-react';
import { db, profileData } from '../db/db';
import { useApp } from '../hooks/useApp';
import { cleanProfileData, sectionById } from '../profile/sections';
import { hasErrors } from '../profile/validate';
import type { ProfileData } from '../profile/model';

/** Einen Abschnitt des Profils bearbeiten (gleiches Formular wie in der Einrichtung). */
export function ProfilEditScreen() {
  const { section: sectionId } = useParams();
  const section = sectionById(sectionId);
  const { profileId, profile } = useApp();
  const navigate = useNavigate();
  const [data, setData] = useState<ProfileData>(() => profileData(profile));
  const [showErrors, setShowErrors] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  if (!section) return <Navigate to="/profil" replace />;

  const errors = showErrors ? section.validate(data) : {};
  const set = (patch: Partial<ProfileData>) => setData((d) => ({ ...d, ...patch }));

  const save = async () => {
    if (hasErrors(section.validate(data))) {
      setShowErrors(true);
      requestAnimationFrame(() =>
        formRef.current?.querySelector('.field-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      );
      return;
    }
    const clean = cleanProfileData(data);
    // Ohne Staunen-Moment muss das Feld ausdrücklich gelöscht werden.
    await db.profiles.update(profileId, { ...clean, wow: clean.wow ?? undefined });
    navigate('/profil');
  };

  const Form = section.Form;
  return (
    <main className="screen">
      <Link to="/profil" className="back-link">
        <ChevronLeft size={22} aria-hidden="true" /> Profil
      </Link>
      <h1 className="screen-title">{section.title}</h1>
      {section.intro && <p className="screen-intro">{section.intro}</p>}
      <div className="onb-form" ref={formRef}>
        <Form data={data} set={set} errors={errors} />
      </div>
      <div className="btn-row onb-actions">
        <button className="btn btn-primary btn-block" onClick={() => void save()}>
          Speichern
        </button>
      </div>
    </main>
  );
}
