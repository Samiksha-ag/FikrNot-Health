// Which channels a user still has to verify.
// Everyone: mobile number. Doctors, labs and admins: email too.
// (A patient's email is optional, so verifying it is optional as well.)
export const pendingVerifications = (user) => {
  if (!user) return [];
  const pending = [];
  if (!user.phoneVerified) pending.push('phone');
  if (user.role !== 'patient' && !user.emailVerified) pending.push('email');
  return pending;
};

export const isFullyVerified = (user) => pendingVerifications(user).length === 0;
