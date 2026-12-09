import { matchedData } from 'express-validator';
import { Lab, LabTestPrice, TestCatalog } from '../models/index.js';
import { findNearbyLabs, searchExpanding, publicLab, publicTest } from '../services/search.js';

// Only verified labs are ever shown to patients. Documents are never included.

// GET /api/labs/search?testId=..&lat=..&lng=..&radiusKm=10&sort=price|distance&homeCollection=true
// "Where near me can I get this test done, and for how much?"
export const searchLabs = async (req, res) => {
  const query = matchedData(req, { locations: ['query'] });
  const test = await TestCatalog.findById(query.testId).lean();
  if (!test) return res.status(404).json({ message: 'This test is not in our catalog' });

  // No distance chosen and nothing nearby -> the search widens by itself (and says so)
  const { results: labs, radiusKm, expanded } = await searchExpanding(
    (km) => findNearbyLabs({ ...query, testId: test._id, radiusKm: km }),
    query.radiusKm
  );
  res.json({ test: publicTest(test), labs, radiusKm, expanded });
};

// GET /api/labs/:id   - public profile of one verified lab, with all its test prices
export const getPublicLab = async (req, res) => {
  const lab = await Lab.findOne({ _id: req.params.id, verificationStatus: 'verified' }).lean();
  if (!lab) return res.status(404).json({ message: 'Lab not found' });

  const prices = await LabTestPrice.find({ lab: lab._id }).populate('test', 'name category description aliases').lean();

  res.json({
    lab: {
      ...publicLab(lab),
      photos: (lab.photos || []).map((photo) => photo.file?.url).filter(Boolean), // public photos only
      // What the FikrNot team checked (shown as the "Verified" explanation).
      // Demo labs were never checked, so they get no verification claims at all.
      verification: lab.isDemo ? null : {
        registrationNumber: lab.registrationNumber,
        registeredWith: lab.registeredWith,
        nablCertificateNumber: lab.nablAccredited ? lab.nablCertificateNumber : undefined,
        registrationChecked: true,
        locationChecked: true,
        verifiedAt: lab.verifiedAt,
        reVerifyBy: lab.reVerifyBy,
      },
      prices: prices
        .filter((p) => p.test)
        .map((p) => ({
          test: publicTest(p.test),
          price: p.price,
          reportTimeHours: p.reportTimeHours,
          homeCollection: p.homeCollection,
        }))
        .sort((a, b) => a.test.category.localeCompare(b.test.category) || a.test.name.localeCompare(b.test.name)),
    },
  });
};
