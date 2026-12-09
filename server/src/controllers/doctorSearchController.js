import { matchedData } from 'express-validator';
import { DoctorProfile, Clinic } from '../models/index.js';
import { findNearbyDoctors, searchExpanding, publicDoctor, publicClinic } from '../services/search.js';

// Only verified doctors are ever shown to patients. Documents are never included.

const USER_FIELDS = 'name';

// GET /api/doctors?lat=28.6&lng=77.2&radiusKm=10&specialty=&maxFee=&language=&gender=&sort=distance|fee
export const searchDoctors = async (req, res) => {
  // matchedData = only the checked + cleaned values (numbers are numbers, empty filters are left out).
  // (In Express 5 req.query is read-only, so the cleaned values are not stored there.)
  const query = matchedData(req, { locations: ['query'] });
  // No distance chosen and nothing nearby -> the search widens by itself (and says so)
  const { results: doctors, radiusKm, expanded } = await searchExpanding(
    (km) => findNearbyDoctors({ ...query, radiusKm: km }),
    query.radiusKm
  );
  res.json({ doctors, radiusKm, expanded });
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
      // What the FikrNot team checked (shown as the "Verified" explanation).
      // Demo profiles were never checked, so they get no verification claims at all.
      verification: profile.isDemo ? null : {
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
