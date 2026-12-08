import { matchedData } from 'express-validator';
import { DoctorProfile, Clinic } from '../models/index.js';
import { MAX_SEARCH_RESULTS } from '../constants.js';

const DEFAULT_RADIUS_KM = 10;

// Only verified doctors are ever shown to patients. Documents are never included.

const USER_FIELDS = 'name';

const publicClinic = (clinic) => ({
  name: clinic.name,
  address: clinic.address,
  latitude: clinic.location.coordinates[1],
  longitude: clinic.location.coordinates[0],
  photos: clinic.photos.map((photo) => photo.file?.url).filter(Boolean), // public photos only
});

const publicDoctor = (profile) => ({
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
  verifiedAt: profile.verifiedAt,
});

// GET /api/doctors?lat=28.6&lng=77.2&radiusKm=10&specialty=&maxFee=&language=&gender=&sort=distance|fee
export const searchDoctors = async (req, res) => {
  // matchedData = only the checked + cleaned values (numbers are numbers, empty filters are left out).
  // (In Express 5 req.query is read-only, so the cleaned values are not stored there.)
  const {
    lat,
    lng,
    radiusKm = DEFAULT_RADIUS_KM,
    specialty,
    maxFee,
    language,
    gender,
    sort = 'distance',
  } = matchedData(req, { locations: ['query'] });

  // 1) Verified doctors that match the filters
  const filter = { verificationStatus: 'verified' };
  if (specialty) filter.specialty = specialty;
  if (typeof maxFee === 'number') filter.fee = { $lte: maxFee };
  if (language) filter.languages = language;
  if (gender) filter.gender = gender;
  const doctorIds = await DoctorProfile.find(filter).distinct('_id');

  if (!doctorIds.length) return res.json({ doctors: [] });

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
    .populate('user', USER_FIELDS)
    .lean();
  const profileById = new Map(profiles.map((p) => [String(p._id), p]));

  const doctors = clinics
    .map((clinic) => {
      const profile = profileById.get(String(clinic.doctor));
      if (!profile) return null;
      return {
        ...publicDoctor(profile),
        distanceKm: Math.round(clinic.distanceMetres / 100) / 10, // one decimal
        clinic: publicClinic(clinic),
      };
    })
    .filter(Boolean);

  if (sort === 'fee') doctors.sort((a, b) => a.fee - b.fee || a.distanceKm - b.distanceKm);

  res.json({ doctors });
};

// GET /api/doctors/:id   - public profile of one verified doctor
export const getPublicDoctor = async (req, res) => {
  const profile = await DoctorProfile.findOne({ _id: req.params.id, verificationStatus: 'verified' })
    .populate('user', USER_FIELDS)
    .lean();
  if (!profile) return res.status(404).json({ message: 'Doctor not found' });

  const clinic = await Clinic.findOne({ doctor: profile._id }).lean();

  res.json({
    doctor: {
      ...publicDoctor(profile),
      // What the FikrNot team checked (shown as the "Verified" explanation)
      verification: {
        registrationNumber: profile.registrationNumber,
        stateCouncil: profile.stateCouncil,
        identityChecked: true,
        registrationChecked: true,
        clinicChecked: true,
        verifiedAt: profile.verifiedAt,
        reVerifyBy: profile.reVerifyBy,
      },
      clinic: clinic && publicClinic(clinic),
    },
  });
};
