import { DoctorProfile, Lab, Pharmacy } from '../models/index.js';

// Readable names for doctors, labs and medical stores, in one query per kind (not one per item).
// refs: [{ type: 'DoctorProfile' | 'Lab' | 'Pharmacy', id }]  ->  Map("id" -> "Dr. Asha Rao" | "City Lab")
export const providerNames = async (refs) => {
  const idsOf = (type) => refs.filter((r) => r.type === type).map((r) => r.id);
  const [doctors, labs, pharmacies] = await Promise.all([
    DoctorProfile.find({ _id: { $in: idsOf('DoctorProfile') } }).populate('user', 'name').select('user').lean(),
    Lab.find({ _id: { $in: idsOf('Lab') } }).select('name').lean(),
    Pharmacy.find({ _id: { $in: idsOf('Pharmacy') } }).select('name').lean(),
  ]);
  return new Map([
    ...doctors.map((d) => [String(d._id), d.user?.name ? `Dr. ${d.user.name}` : null]),
    ...labs.map((l) => [String(l._id), l.name]),
    ...pharmacies.map((p) => [String(p._id), p.name]),
  ]);
};
