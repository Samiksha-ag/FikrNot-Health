// Same rules as server/src/validators/labValidators.js and server/scripts/seedTests.js.

export const MAX_LAB_PHOTOS = 4;

// Categories used in the test catalog (server/src/constants.js TEST_CATEGORIES)
export const TEST_CATEGORIES = ['Blood', 'Diabetes', 'Thyroid', 'Heart', 'Kidney', 'Liver', 'Vitamin', 'Urine', 'Other'];

// Report time choices a lab can pick (in hours)
export const REPORT_TIME_OPTIONS = [4, 6, 12, 24, 48, 72, 168];

export const MAX_TEST_PRICE = 100000;

// Public registers an admin uses to check a lab
export const NABL_DIRECTORY_URL = 'https://nabl-india.org/';
export const CLINICAL_ESTABLISHMENTS_URL = 'https://clinicalestablishments.mohfw.gov.in/';
