package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Exceptions.FileStorageException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class LocalFileStorageService {

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    private final Path uploadRoot;
    private final String backendBaseUrl;

    public LocalFileStorageService(
            @Value("${beforeitgoes.storage.upload-dir:./uploads}") String uploadDirectory,
            @Value("${beforeitgoes.backend-base-url:http://localhost:8089/backend}") String backendBaseUrl
    ) {
        this.uploadRoot = Paths.get(uploadDirectory).toAbsolutePath().normalize();
        this.backendBaseUrl = backendBaseUrl.endsWith("/") ? backendBaseUrl.substring(0, backendBaseUrl.length() - 1) : backendBaseUrl;
    }

    public boolean hasFile(MultipartFile file) {
        return file != null && !file.isEmpty();
    }

    public String storeBusinessPhoto(MultipartFile file) {
        return storeBusinessPhoto(file, null);
    }

    public String storeBusinessPhoto(MultipartFile file, Long userId) {
        validateImage(file);

        String extension = resolveExtension(file);
        String ownerPrefix = userId != null ? "user-" + userId : "pending";
        String generatedFileName = ownerPrefix + "-" + System.currentTimeMillis() + "-" + UUID.randomUUID() + extension;
        Path targetDirectory = uploadRoot.resolve("vendor-photos");
        Path targetFile = targetDirectory.resolve(generatedFileName);

        try {
            Files.createDirectories(targetDirectory);
            Files.copy(file.getInputStream(), targetFile, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException exception) {
            throw new FileStorageException("Unable to store the selected image.", exception);
        }

        return backendBaseUrl + "/uploads/vendor-photos/" + generatedFileName;
    }

    public String storeVendorPhoto(MultipartFile file) {
        return storeBusinessPhoto(file);
    }

    public Path getUploadRoot() {
        return uploadRoot;
    }

    private void validateImage(MultipartFile file) {
        if (!hasFile(file)) {
            throw new FileStorageException("No image file was provided.");
        }

        if (!ALLOWED_CONTENT_TYPES.contains(file.getContentType())) {
            throw new FileStorageException("Only JPG, PNG or WEBP images are allowed.");
        }

        String originalFilename = StringUtils.cleanPath(file.getOriginalFilename() == null ? "" : file.getOriginalFilename());
        if (originalFilename.contains("..")) {
            throw new FileStorageException("Invalid file name.");
        }
    }

    private String resolveExtension(MultipartFile file) {
        String originalFilename = StringUtils.cleanPath(file.getOriginalFilename() == null ? "" : file.getOriginalFilename());
        int dotIndex = originalFilename.lastIndexOf('.');
        if (dotIndex >= 0) {
            return originalFilename.substring(dotIndex).toLowerCase(Locale.ROOT);
        }

        return switch (file.getContentType()) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
    }
}
