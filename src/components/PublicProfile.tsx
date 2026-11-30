import { useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../api';
import { profileAge, profilePhotoDescriptionLimit, profilePhotoMaxBytes, profilePhotoMaxSide, profileTextLimits, type ProfilePhoto, type ProfileTextField, type PublicProfile } from '../public-profile';
import { ChatFeedback, useChatAction, useChatRead, type ChatCopy } from './PublicChatParts';

const fields = Object.keys(profileTextLimits) as ProfileTextField[];

async function preparePhoto(file: File) {
  if (file.size > 12 * 1024 * 1024) throw new Error('Profile photo too large');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Invalid profile photo');
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('Invalid profile photo'); });
  try {
    const scale = Math.min(1, profilePhotoMaxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Invalid profile photo');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL('image/jpeg', 0.82);
    if (!image.startsWith('data:image/jpeg;base64,')) throw new Error('Invalid profile photo');
    if (image.length > Math.floor(profilePhotoMaxBytes / 3) * 4) throw new Error('Profile photo too large');
    return image;
  } finally {
    bitmap.close();
  }
}

function ProfileImage({ nickname, photo, t }: { nickname: string; photo: ProfilePhoto; t: ChatCopy['t'] }) {
  return <img className="public-profile-image"
    src={`/api/public/profiles/${encodeURIComponent(nickname)}/photo?v=${encodeURIComponent(photo.version)}`}
    alt={photo.description || `${t('profilePhoto')}: ${nickname}`} />;
}

export function ProfileDialog({ nickname, editing = false, visibility = 0, onClose, ...copy }: ChatCopy & {
  nickname: string; editing?: boolean; visibility?: number; onClose: () => void;
}) {
  const { t, errorText } = copy;
  const dialog = useRef<HTMLDialogElement>(null);
  const [revision, retry] = useState(0);
  const path = editing ? '/public/profile' : `/public/profiles/${encodeURIComponent(nickname)}`;
  const snapshot = useChatRead<PublicProfile>(path, 'profile', revision, visibility);
  useLayoutEffect(() => { dialog.current?.showModal(); }, []);

  return <dialog ref={dialog} className="public-profile" aria-labelledby="profile-title" onClose={onClose}>
    <header className="public-profile-head">
      <h2 id="profile-title">{editing ? t('profileMine') : <bdi>{snapshot?.value?.nickname ?? nickname}</bdi>}</h2>
      <button className="quiet" type="button" onClick={() => dialog.current?.close()}>{t('profileClose')}</button>
    </header>
    {snapshot?.value ? (editing ? <>
      <ProfilePhotoEditor profile={snapshot.value} {...copy} />
      <ProfileEditor profile={snapshot.value} {...copy} />
    </> :
      <ProfileDetailsView profile={snapshot.value} t={t} />) : snapshot?.error ?
      <>
        <p className="error" role="alert">{errorText(snapshot.error)}</p>
        <button type="button" onClick={() => retry(value => value + 1)}>{t('entryRetry')}</button>
      </> : <p role="status">{t('profileLoad')}</p>}
  </dialog>;
}

function ProfileDetailsView({ profile, t }: { profile: PublicProfile; t: ChatCopy['t'] }) {
  const shown = (['age', ...fields] as const).filter(field => profile.details[field] !== undefined);
  if (!shown.length && !profile.photo) return <p>{t('profileEmpty')}</p>;
  return <>
    {profile.photo && <ProfileImage nickname={profile.nickname} photo={profile.photo} t={t} />}
    {!!shown.length && <dl className="public-profile-grid">
    {shown.map(field => <div key={field} className={field === 'about' ? 'public-profile-wide' : undefined}>
      <dt>{t(`profile_${field}`)}</dt>
      <dd dir="auto">{profile.details[field]}</dd>
    </div>)}
    </dl>}
  </>;
}

function ProfilePhotoEditor({ profile, ...copy }: ChatCopy & { profile: PublicProfile }) {
  const { t } = copy;
  const [photo, setPhoto] = useState(profile.photo);
  const [file, setFile] = useState<File>();
  const [description, setDescription] = useState(profile.photo?.description ?? '');
  const picker = useRef<HTMLInputElement>(null);
  const focusPicker = useRef(false);
  const { busy, error, notice, run } = useChatAction(copy, () => {});
  useLayoutEffect(() => {
    if (!busy && focusPicker.current) {
      focusPicker.current = false;
      picker.current?.focus();
    }
  }, [busy]);
  const update = (action: 'save' | 'remove') => {
    void run(async () => {
      if (action === 'remove') return api('/public/profile/photo', { action });
      const image = file ? await preparePhoto(file) : undefined;
      return api('/public/profile/photo', { action, image, description });
    }, (result: { photo: ProfilePhoto | null }) => {
      setPhoto(result.photo ?? undefined);
      setDescription(result.photo?.description ?? '');
      setFile(undefined);
      if (picker.current) picker.current.value = '';
      if (action === 'remove') focusPicker.current = true;
    }, action === 'remove' ? 'profilePhotoRemoved' : 'profilePhotoSaved');
  };
  return <form className="public-profile-form" onSubmit={event => { event.preventDefault(); update('save'); }}>
    <h3>{t('profilePhoto')}</h3>
    {photo && <ProfileImage nickname={profile.nickname} photo={photo} t={t} />}
    <fieldset disabled={busy} className="public-profile-grid">
      <label className="public-profile-wide">{t('profilePhotoChoose')}
        <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="profile-photo-hint"
          onChange={event => setFile(event.target.files?.[0])} />
      </label>
      <p id="profile-photo-hint" className="public-profile-wide">{t('profilePhotoHint')}</p>
      {(file || photo) && <label className="public-profile-wide">{t('profilePhotoDescription')}
        <input dir="auto" value={description} maxLength={profilePhotoDescriptionLimit}
          onChange={event => setDescription(event.target.value)} />
      </label>}
    </fieldset>
    <div className="row">
      <button className="primary" disabled={busy || (!file && (!photo || photo.description === description))}>{t(busy ? 'profileSaving' : 'profilePhotoSave')}</button>
      {photo && <button type="button" disabled={busy} onClick={() => update('remove')}>{t('profilePhotoRemove')}</button>}
    </div>
    <ChatFeedback error={error} notice={notice} />
  </form>;
}

function ProfileEditor({ profile, ...copy }: ChatCopy & { profile: PublicProfile }) {
  const { t } = copy;
  const { busy, error, notice, run } = useChatAction(copy, () => {});
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const age = data.get('age');
    const details = Object.fromEntries(fields.map(field => [field, data.get(field)]));
    void run(() => api('/public/profile', { ...details, age: age ? Number(age) : undefined }), undefined, 'profileSaved');
  };

  return <form onSubmit={save} className="public-profile-form">
    <h3>{t('profileDetails')}</h3>
    <p id="profile-hint">{t('profileHint')}</p>
    <fieldset className="public-profile-grid" disabled={busy} aria-describedby="profile-hint">
      <label>{t('nickname')}<input value={profile.nickname} dir="auto" readOnly /></label>
      <label>{t('profile_age')}<input name="age" type="number" min={profileAge.min} max={profileAge.max} defaultValue={profile.details.age} /></label>
      {fields.map(field => <label key={field} className={field === 'about' ? 'public-profile-wide' : undefined}>
        {t(`profile_${field}`)}
        {field === 'about' ? <textarea name={field} rows={5} dir="auto" maxLength={profileTextLimits[field]} defaultValue={profile.details[field]} /> :
          <input name={field} dir="auto" maxLength={profileTextLimits[field]} defaultValue={profile.details[field]} />}
      </label>)}
    </fieldset>
    <button className="primary" disabled={busy}>{t(busy ? 'profileSaving' : 'profileSave')}</button>
    <ChatFeedback error={error} notice={notice} />
  </form>;
}
