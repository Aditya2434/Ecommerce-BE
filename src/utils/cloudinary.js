const cloudinary = require('../config/cloudinary');
const streamifier = require('streamifier');
const uploadToCloudinary = (buffer, folder = 'products') => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: folder,
        resource_type: 'image'
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result.secure_url);
        }
      }
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};
const deleteFromCloudinary = async (imageUrl) => {
  try {
    const parts = imageUrl.split('/');
    const filename = parts[parts.length - 1];
    const publicId = `products/${filename.split('.')[0]}`;
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error('Error deleting from Cloudinary:', error);
  }
};
module.exports = {
  uploadToCloudinary,
  deleteFromCloudinary
};
