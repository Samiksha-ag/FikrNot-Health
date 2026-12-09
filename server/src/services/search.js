import { DoctorProfile, Clinic, Lab, LabTestPrice } from '../models/index.js';
import { MAX_SEARCH_RESULTS, SEARCH_RADIUS_KM } from '../constants.js';

// Nearby search, shared by the search pages and the AI assistant.
// Only VERIFIED doctors and labs are ever returned. Documents are never included.

export const DEFAULT_RADIUS_KM = 10;

// Nothing found at the default distance? Look wider (25 km, then 50 km) instead of showing an
// empty page. A distance the patient picked themselves is always respected as it is.
// find(radiusKm) runs one search. Returns { results, radiusKm (the one used), expanded }.
export const searchExpanding = async (find, chosenRadiusKm) => {
  if (chosenRadiusKm) return { results: await find(chosenRadiusKm), radiusKm: chosenRadiusKm, expanded: false };

  const steps = SEARCH_RADIUS_KM.filter((km) => km >= DEFAULT_RADIUS_KM);
  let results = [];
  for (const radiusKm of steps) {
    results = await find(radiusKm);
    if (results.length) return { results, radiusKm, expanded: radiusKm !== DEFAULT_RADIUS_KM };
  }
  return { results, radiusKm: steps.at(-1), expanded: true };
};

const oneDecimalKm = (metres) => Math.round(metres / 100) / 10;

export const publicClinic = (clinic) => ({
  name: clinic.name,
  address: clinic.address,
  latitude: clinic.location.coordinates[1],
  longitude: clinic.location.coordinates[0],
  photos: clinic.photos.map((photo) => photo.file?.url).filter(Boolean), // public photos only
});

export const publicDoctor = (profile) => ({
  id: profile._id,
  name: profile.user?.name,
  specialty: profile.specialty,
  qualification: profile.qualification,
  fee: profile.fee,
  languages: profile.languages,
  gender: profile.gender,
  timings: profile.timings,
  ratingAvg: profile.ratingAvg,
  ratingCount: profile.ratingCount,
  verifiedAt: profile.isDemo ? null : profile.verifiedAt, // sample data is never "verified"
  isDemo: Boolean(profile.isDemo), // sample data: the app shows a "Demo" badge
});

export const publicTest = (test) => ({
  id: test._id,
  name: test.name,
  category: test.category,
  description: test.description,
  aliases: test.aliases,
});

export const publicLab = (lab) => ({
  id: lab._id,
  name: lab.name,
  address: lab.address,
  latitude: lab.location.coordinates[1],
  longitude: lab.location.coordinates[0],
  timings: lab.timings,
  nablAccredited: lab.nablAccredited,
  verifiedAt: lab.isDemo ? null : lab.verifiedAt, // sample data is never "verified"
  isDemo: Boolean(lab.isDemo), // sample data: the app shows a "Demo" badge
});

// Verified doctors whose clinic is within radiusKm, nearest first (or cheapest first with sort 'fee')
export const findNearbyDoctors = async ({ lat, lng, radiusKm = DEFAULT_RADIUS_KM, specialty, maxFee, language, gender, sort = 'distance', limit = MAX_SEARCH_RESULTS }) => {
  // 1) Verified doctors that match the filters
  const filter = { verificationStatus: 'verified' };
  if (specialty) filter.specialty = specialty;
  if (typeof maxFee === 'number') filter.fee = { $lte: maxFee };
  if (language) filter.languages = language;
  if (gender) filter.gender = gender;
  const doctorIds = await DoctorProfile.find(filter).distinct('_id');
  if (!doctorIds.length) return [];

  // 2) Their clinics, nearest first, within the radius.
  //    $geoNear uses the 2dsphere index and adds the distance in metres. Order is [lng, lat]!
  const clinics = await Clinic.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [lng, lat] },
        distanceField: 'distanceMetres',
        maxDistance: radiusKm * 1000,
        query: { doctor: { $in: doctorIds } },
        spherical: true,
      },
    },
    { $limit: MAX_SEARCH_RESULTS },
  ]);

  // 3) Attach each clinic's doctor
  const profiles = await DoctorProfile.find({ _id: { $in: clinics.map((c) => c.doctor) } })
    .populate('user', 'name')
    .lean();
  const profileById = new Map(profiles.map((p) => [String(p._id), p]));

  const doctors = clinics
    .map((clinic) => {
      const profile = profileById.get(String(clinic.doctor));
      if (!profile) return null;
      return { ...publicDoctor(profile), distanceKm: oneDecimalKm(clinic.distanceMetres), clinic: publicClinic(clinic) };
    })
    .filter(Boolean);

  if (sort === 'fee') doctors.sort((a, b) => a.fee - b.fee || a.distanceKm - b.distanceKm);
  return doctors.slice(0, limit);
};

// Verified labs within radiusKm that offer one test, cheapest first (or nearest first with sort 'distance')
export const findNearbyLabs = async ({ testId, lat, lng, radiusKm = DEFAULT_RADIUS_KM, sort = 'price', homeCollection, limit = MAX_SEARCH_RESULTS }) => {
  // 1) Every lab that has a price for this test
  const priceFilter = { test: testId };
  if (homeCollection) priceFilter.homeCollection = true;
  const prices = await LabTestPrice.find(priceFilter).lean();
  if (!prices.length) return [];
  const priceByLab = new Map(prices.map((p) => [String(p.lab), p]));

  // 2) Of those, the verified labs within the radius, nearest first ([lng, lat] order!)
  const labs = await Lab.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [lng, lat] },
        distanceField: 'distanceMetres',
        maxDistance: radiusKm * 1000,
        query: { _id: { $in: prices.map((p) => p.lab) }, verificationStatus: 'verified' },
        spherical: true,
      },
    },
    { $limit: MAX_SEARCH_RESULTS },
    { $project: { name: 1, address: 1, location: 1, timings: 1, nablAccredited: 1, verifiedAt: 1, isDemo: 1, distanceMetres: 1 } },
  ]);

  const results = labs.map((lab) => {
    const price = priceByLab.get(String(lab._id));
    return {
      ...publicLab(lab),
      distanceKm: oneDecimalKm(lab.distanceMetres),
      price: price.price,
      reportTimeHours: price.reportTimeHours,
      homeCollection: price.homeCollection,
    };
  });

  if (sort === 'price') results.sort((a, b) => a.price - b.price || a.distanceKm - b.distanceKm);
  return results.slice(0, limit);
};
