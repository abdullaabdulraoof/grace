import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import dotenv from 'dotenv';
dotenv.config();

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// Configure Storage
const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'grace_driver_uploads',
        allowed_formats: ['jpg', 'png', 'jpeg', 'webp'],
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

// Export the middleware for driver docs
export const uploadDriverDocs = upload.fields([
    { name: 'photo', maxCount: 1 },
    { name: 'aadharImage', maxCount: 1 },
    { name: 'licenseImage', maxCount: 1 },
    { name: 'policeClearanceImage', maxCount: 1 }
]);

// Middleware for odometer images
export const uploadOdometerImages = upload.fields([
    { name: 'startOdometerImage', maxCount: 1 },
    { name: 'endOdometerImage', maxCount: 1 }
]);
