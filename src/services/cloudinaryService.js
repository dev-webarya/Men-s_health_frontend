/**
 * Cloudinary Service
 * ------------------
 * Handles image and file uploads to Cloudinary.
 */

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const API_KEY = import.meta.env.VITE_CLOUDINARY_API_KEY;
const FOLDER = import.meta.env.VITE_CLOUDINARY_FOLDER || 'mens-health';
const UPLOAD_PRESET = 'mens_health_uploads'; // Unsigned upload preset

/**
 * Upload a file to Cloudinary
 * @param {File} file - The file to upload
 * @param {string} folder - The folder path in Cloudinary (e.g., 'doctors', 'patients', 'reports')
 * @param {object} options - Additional upload options
 * @returns {Promise<{success: boolean, url?: string, publicId?: string, error?: string}>}
 */
export const uploadToCloudinary = async (file, folder = 'misc', options = {}) => {
  try {
    if (!file) {
      return { success: false, error: 'No file provided' };
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return { success: false, error: 'File size exceeds 10MB limit' };
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      return { success: false, error: 'Invalid file type. Only images and PDFs are allowed' };
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);
    formData.append('folder', `${FOLDER}/${folder}`);
    formData.append('api_key', API_KEY);

    // Add transformation options if provided
    if (options.width) formData.append('width', options.width);
    if (options.height) formData.append('height', options.height);
    if (options.crop) formData.append('crop', options.crop);
    if (options.quality) formData.append('quality', options.quality);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || 'Upload failed');
    }

    return {
      success: true,
      url: data.secure_url,
      publicId: data.public_id,
      format: data.format,
      width: data.width,
      height: data.height,
      bytes: data.bytes,
    };
  } catch (error) {
    console.error('Cloudinary upload error:', error);
    return {
      success: false,
      error: error.message || 'Failed to upload file',
    };
  }
};

/**
 * Upload multiple files to Cloudinary
 * @param {File[]} files - Array of files to upload
 * @param {string} folder - The folder path in Cloudinary
 * @param {object} options - Additional upload options
 * @returns {Promise<{success: boolean, results?: array, error?: string}>}
 */
export const uploadMultipleToCloudinary = async (files, folder = 'misc', options = {}) => {
  try {
    if (!files || files.length === 0) {
      return { success: false, error: 'No files provided' };
    }

    const uploadPromises = files.map(file => uploadToCloudinary(file, folder, options));
    const results = await Promise.all(uploadPromises);

    const failed = results.filter(r => !r.success);
    if (failed.length > 0) {
      return {
        success: false,
        results,
        error: `${failed.length} of ${files.length} uploads failed`,
      };
    }

    return {
      success: true,
      results,
    };
  } catch (error) {
    console.error('Cloudinary multiple upload error:', error);
    return {
      success: false,
      error: error.message || 'Failed to upload files',
    };
  }
};

/**
 * Delete an image from Cloudinary
 * Note: This requires backend integration with API secret for security
 * @param {string} publicId - The public ID of the image to delete
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export const deleteFromCloudinary = async (publicId) => {
  try {
    if (!publicId) {
      return { success: false, error: 'No public ID provided' };
    }

    // This should be done through backend for security
    const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
    const response = await fetch(`${API_BASE_URL}/cloudinary/delete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
      },
      body: JSON.stringify({ public_id: publicId }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Delete failed');
    }

    return { success: true };
  } catch (error) {
    console.error('Cloudinary delete error:', error);
    return {
      success: false,
      error: error.message || 'Failed to delete file',
    };
  }
};

/**
 * Get optimized image URL with transformations
 * @param {string} url - The original Cloudinary URL
 * @param {object} options - Transformation options
 * @returns {string}
 */
export const getOptimizedUrl = (url, options = {}) => {
  if (!url) return '';

  const { width, height, crop = 'fill', quality = 'auto', format = 'auto' } = options;

  // If URL already has transformations, replace them
  const baseUrl = url.replace(/\/upload\/.*v\d+\//, '/upload/');

  // Build transformation string
  const transformations = [];
  if (width) transformations.push(`w_${width}`);
  if (height) transformations.push(`h_${height}`);
  if (crop) transformations.push(`c_${crop}`);
  if (quality) transformations.push(`q_${quality}`);
  if (format) transformations.push(`f_${format}`);

  if (transformations.length === 0) return url;

  return baseUrl.replace('/upload/', `/upload/${transformations.join(',')}/`);
};

/**
 * Upload doctor document (degree, registration, ID proof)
 * @param {File} file - The document file
 * @param {string} doctorId - The doctor's ID
 * @param {string} type - Document type (degree|registration|id_proof)
 */
export const uploadDoctorDocument = async (file, doctorId, type) => {
  return uploadToCloudinary(file, `doctors/${doctorId}/documents`, {
    width: 1200,
    quality: 80,
  });
};

/**
 * Upload patient report/image
 * @param {File} file - The file to upload
 * @param {string} patientId - The patient's ID
 * @param {string} category - Report category (lab|prescription|consultation)
 */
export const uploadPatientReport = async (file, patientId, category) => {
  return uploadToCloudinary(file, `patients/${patientId}/reports/${category}`, {
    width: 1600,
    quality: 85,
  });
};

/**
 * Upload profile image
 * @param {File} file - The image file
 * @param {string} userId - User ID
 * @param {string} role - User role (patient|doctor)
 */
export const uploadProfileImage = async (file, userId, role) => {
  return uploadToCloudinary(file, `${role}s/${userId}/profile`, {
    width: 400,
    height: 400,
    crop: 'fill',
    quality: 90,
  });
};

export default {
  uploadToCloudinary,
  uploadMultipleToCloudinary,
  deleteFromCloudinary,
  getOptimizedUrl,
  uploadDoctorDocument,
  uploadPatientReport,
  uploadProfileImage,
};
