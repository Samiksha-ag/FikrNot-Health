import { DoctorProfile, Lab } from '../models/index.js';

// How many REAL providers are live (demo/sample records never count).
// The home page uses this to say honestly whether the pilot has real listings yet.
const CACHE_MS = 5 * 60 * 1000;
let cache = { data: null, at: 0 };

// GET /api/stats/public
export const getPublicStats = async (req, res) => {
  if (!cache.data || Date.now() - cache.at > CACHE_MS) {
    const real = { verificationStatus: 'verified', isDemo: { $ne: true } };
    const demo = { verificationStatus: 'verified', isDemo: true };
    const [verifiedDoctors, verifiedLabs, demoDoctors, demoLabs] = await Promise.all([
      DoctorProfile.countDocuments(real),
      Lab.countDocuments(real),
      DoctorProfile.countDocuments(demo),
      Lab.countDocuments(demo),
    ]);
    cache = { data: { verifiedDoctors, verifiedLabs, demoDoctors, demoLabs }, at: Date.now() };
  }
  res.json(cache.data);
};
