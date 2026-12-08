import { getCloudinary } from '../config/cloudinary.js';

// File storage on Cloudinary.
//
// Two kinds of files:
//  - public  (clinic photos): normal URL, can be shown to patients later
//  - private (Aadhaar, selfie, address proof): uploaded with type "private", so the
//    file has NO public link. Admins get a signed link that expires in a few minutes.

const SIGNED_LINK_SECONDS = 10 * 60;

// Upload an in-memory file (from Multer) and return what we store in MongoDB
export const uploadImage = (buffer, { folder, isPrivate = false }) =>
  new Promise((resolve, reject) => {
    const cloudinary = getCloudinary();
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        type: isPrivate ? 'private' : 'upload',
      },
      (error, result) => {
        if (error) return reject(new Error(error.message || 'Upload failed'));
        resolve({
          publicId: result.public_id,
          url: isPrivate ? undefined : result.secure_url,
          format: result.format,
          resourceType: result.resource_type,
          isPrivate,
        });
      }
    );
    stream.end(buffer);
  });

// Best-effort delete (used to clean up after a failed or replaced application)
export const deleteFile = async (file) => {
  if (!file?.publicId) return;
  try {
    await getCloudinary().uploader.destroy(file.publicId, {
      resource_type: file.resourceType || 'image',
      type: file.isPrivate ? 'private' : 'upload',
      invalidate: true,
    });
  } catch (error) {
    console.error('Could not delete file from Cloudinary:', error.message);
  }
};

export const deleteFiles = (files) => Promise.all(files.filter(Boolean).map(deleteFile));

// A link an admin can open. Private files get a signed link that stops working after 10 minutes.
export const viewUrl = (file) => {
  if (!file) return null;
  if (!file.isPrivate) return file.url;
  const cloudinary = getCloudinary();
  return cloudinary.utils.private_download_url(file.publicId, file.format, {
    resource_type: file.resourceType || 'image',
    type: 'private',
    expires_at: Math.floor(Date.now() / 1000) + SIGNED_LINK_SECONDS,
  });
};

export const SIGNED_LINK_MINUTES = SIGNED_LINK_SECONDS / 60;
