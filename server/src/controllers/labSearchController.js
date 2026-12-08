import { matchedData } from 'express-validator';
import { Lab, LabTestPrice, TestCatalog } from '../models/index.js';
import { MAX_SEARCH_RESULTS } from '../constants.js';

const DEFAULT_RADIUS_KM = 10;

// Only verified labs are ever shown to patients. Documents are never included.

const publicTest = (test) => ({
  id: test._id,
  name: test.name,
  category: test.category,
  description: test.description,
  aliases: test.aliases,
});

const publicLab = (lab) => ({
  id: lab._id,
  name: lab.name,
  address: lab.address,
  latitude: lab.location.coordinates[1],
  longitude: lab.location.coordinates[0],
  timings: lab.timings,
  nablAccredited: lab.nablAccredited,
  verifiedAt: lab.verifiedAt,
});

// GET /api/labs/search?testId=..&lat=..&lng=..&radiusKm=10&sort=price|distance&homeCollection=true
// "Where near me can I get this test done, and for how much?"
export const searchLabs = async (req, res) => {
  const {
    testId,
    lat,
    lng,
    radiusKm = DEFAULT_RADIUS_KM,
    sort = 'price',
    homeCollection,
  } = matchedData(req, { locations: ['query'] });

  const test = await TestCatalog.findById(testId).lean();
  if (!test) return res.status(404).json({ message: 'This test is not in our catalog' });

  // 1) Every lab that has a price for this test
  const priceFilter = { test: test._id };
  if (homeCollection) priceFilter.homeCollection = true;
  const prices = await LabTestPrice.find(priceFilter).lean();
  if (!prices.length) return res.json({ test: publicTest(test), labs: [] });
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
    { $project: { name: 1, address: 1, location: 1, timings: 1, nablAccredited: 1, verifiedAt: 1, distanceMetres: 1 } },
  ]);

  const results = labs.map((lab) => {
    const price = priceByLab.get(String(lab._id));
    return {
      ...publicLab(lab),
      distanceKm: Math.round(lab.distanceMetres / 100) / 10, // one decimal
      price: price.price,
      reportTimeHours: price.reportTimeHours,
      homeCollection: price.homeCollection,
    };
  });

  if (sort === 'price') results.sort((a, b) => a.price - b.price || a.distanceKm - b.distanceKm);

  res.json({ test: publicTest(test), labs: results });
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
      // What the FikrNot team checked (shown as the "Verified" explanation)
      verification: {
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
