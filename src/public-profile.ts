export const profileTextLimits = {
  location: 100,
  genderIdentity: 80,
  pronouns: 60,
  orientation: 80,
  languages: 100,
  lookingFor: 240,
  interests: 240,
  about: 1200,
} as const;

export const profileAge = { min: 18, max: 120 };

export type ProfileTextField = keyof typeof profileTextLimits;
export type ProfileDetails = Partial<Record<ProfileTextField, string> & { age: number }>;
export const profilePhotoMaxBytes = 512 * 1024;
export const profilePhotoMaxSide = 800;
export const profilePhotoDescriptionLimit = 250;
export type ProfilePhoto = { version: string; description: string };
export type PublicProfile = { nickname: string; details: ProfileDetails; photo?: ProfilePhoto };
