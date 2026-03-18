package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.beforeitgoes.backend.Exceptions.exceptionsMarketPlace.ImageUploadException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class CloudinaryService {

    private final Cloudinary cloudinary;

    // ──────────────────────────────────────────────
    // UPLOAD IMAGE
    // ──────────────────────────────────────────────

    public String uploadImage(MultipartFile file) {
        try {
            Map uploadResult = cloudinary.uploader().upload(
                    file.getBytes(),
                    ObjectUtils.asMap(
                            "folder", "beforeitgoes/offers",
                            "resource_type", "image",
                            "quality",        "auto",        // ← compression auto
                            "fetch_format",   "auto",        // ← format optimal (WebP si supporté)
                            "width",          800,           // ← max 800px de large
                            "crop",           "limit"        // ← pas d'agrandissement
                    )
            );
            String url = (String) uploadResult.get("secure_url");
            log.info("Image uploadée avec succès : {}", url);
            return url;

        } catch (IOException e) {
            log.error("Erreur lors de l'upload de l'image : {}", e.getMessage());
            throw new ImageUploadException("Échec de l'upload de l'image : " + e.getMessage());
        }
    }

    // ──────────────────────────────────────────────
    // DELETE IMAGE (BONUS)
    // ──────────────────────────────────────────────

    public void deleteImage(String imageUrl) {
        try {
            // Extraire le publicId depuis l'URL
            // Ex: https://res.cloudinary.com/.../beforeitgoes/offers/abc123
            String publicId = extractPublicId(imageUrl);
            cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
            log.info("Image supprimée de Cloudinary : {}", publicId);

        } catch (IOException e) {
            log.warn("Impossible de supprimer l'image Cloudinary : {}", e.getMessage());
        }
    }

    private String extractPublicId(String imageUrl) {
        // Extrait "beforeitgoes/offers/abc123" depuis l'URL complète
        String[] parts = imageUrl.split("/upload/");
        if (parts.length < 2) return imageUrl;
        String afterUpload = parts[1];
        // Enlever la version (v1234567/) si présente
        if (afterUpload.startsWith("v")) {
            afterUpload = afterUpload.replaceFirst("v\\d+/", "");
        }
        // Enlever l'extension (.jpg, .png, etc.)
        return afterUpload.replaceAll("\\.[^.]+$", "");
    }
}
